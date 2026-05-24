import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CouponsService } from '../coupons/coupons.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderStatus, PaymentStatus, FulfillmentStatus, Prisma } from '@prisma/client';
import { CartService } from '../cart/cart.service';
import crypto from 'crypto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly cartService: CartService,
  ) {}

  /**
   * Create a new order from an existing cart.
   */
  async create(dto: CreateOrderDto, userId?: string, email?: string, sessionId?: string) {
    const effectiveSessionId = userId ? undefined : sessionId;
    const cart = await this.resolveCart(dto.cartId, userId, effectiveSessionId);

    this.validateCartState(cart);

    const resolvedEmail = await this.resolveEmail(dto.email, email, userId, cart);

    if (!dto.shippingAddressId && !dto.newShippingAddress) {
      throw new BadRequestException('Shipping address is required');
    }

    const pricing = await this.calculatePricing(cart, dto.shippingMethodCode, dto.couponCode, userId, resolvedEmail);
    const result = await this.runCreateOrderTransaction(cart, dto, userId, resolvedEmail, pricing);

    await this.safeInvalidateCartCache(cart.id, userId, cart.sessionId);

    return result;
  }

  private async resolveCart(cartId: string, userId?: string, sessionId?: string) {
    const cartResponse = await this.cartService.getCart(cartId, userId, sessionId);
    const cart = cartResponse?.data;

    if (!cart) {
      throw new BadRequestException('Cart not found');
    }

    return cart;
  }

  private validateCartState(cart: any) {
    if (cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    if (cart.status === 'CONVERTED') {
      throw new BadRequestException('Cart has already been checked out');
    }
  }

  private async resolveEmail(dtoEmail?: string, guardEmail?: string, userId?: string, cart?: any) {
    const resolvedEmail = dtoEmail || guardEmail || cart?.user?.email || '';
    if (resolvedEmail) return resolvedEmail;

    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (user?.email) return user.email;
    }

    throw new BadRequestException('Email is required to place an order');
  }

  private async calculatePricing(
    cart: any,
    shippingMethodCode?: string,
    couponCode?: string,
    userId?: string,
    resolvedEmail?: string,
  ) {
    const subtotal = cart.items.reduce(
      (sum: number, item: any) => sum + Number(item.price) * item.quantity,
      0,
    );

    let shippingCost = 0;
    let shippingMethodName = 'Standard shipping';

    if (shippingMethodCode) {
      const method = await this.prisma.shippingMethod.findUnique({
        where: { code: shippingMethodCode },
      });
      if (!method || !method.isActive) {
        throw new BadRequestException('Invalid or inactive shipping method');
      }

      shippingCost = Number(method.price);
      shippingMethodName = method.name;
      if (method.freeShippingThreshold && subtotal >= Number(method.freeShippingThreshold)) {
        shippingCost = 0;
      }
    }

    let discount = 0;
    let appliedCouponId: string | undefined;

    if (couponCode) {
      try {
        const couponResult = await this.couponsService.validate(
          {
            code: couponCode,
            cartId: cart.id,
            cartItems: cart.items.map((item: any) => ({
              productId: item.productId,
              categoryId: item.product?.categoryId || undefined,
              price: Number(item.price),
              quantity: item.quantity,
            })),
          },
          userId,
          resolvedEmail,
        );
        discount = Number(couponResult.discountAmount) || 0;
        appliedCouponId = couponResult.coupon.id;

        if (couponResult.isFreeShipping) {
          shippingCost = 0;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        throw new BadRequestException(`Invalid coupon: ${message}`);
      }
    }

    return {
      subtotal,
      shippingCost,
      shippingMethodName,
      discount,
      appliedCouponId,
      total: Math.max(0, subtotal + shippingCost - discount),
    };
  }

  private async runCreateOrderTransaction(
    cart: any,
    dto: CreateOrderDto,
    userId: string | undefined,
    resolvedEmail: string,
    pricing: {
      subtotal: number;
      shippingCost: number;
      shippingMethodName: string;
      discount: number;
      appliedCouponId?: string;
      total: number;
    },
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const cartClaim = await tx.cart.updateMany({
          where: {
            id: cart.id,
            status: 'ACTIVE',
          },
          data: {
            status: 'CONVERTED',
            sessionId: null,
          },
        });

        if (cartClaim.count === 0) {
          throw new BadRequestException('Cart has already been checked out');
        }

        await this.deductInventory(tx, cart.items);

        let finalAddressId = dto.shippingAddressId;
        if (dto.newShippingAddress) {
          const address = await tx.address.create({
            data: {
              ...dto.newShippingAddress,
              userId,
            },
          });
          finalAddressId = address.id;
        }

        const order = await this.createOrderRecord(tx, cart, dto, userId, resolvedEmail, pricing, finalAddressId);

        await tx.orderItem.createMany({
          data: cart.items.map((item: any) => ({
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            title: item.product.title,
            variantTitle: item.variant.title,
            sku: item.variant.sku,
            quantity: item.quantity,
            price: item.price,
            total: Number(item.price) * item.quantity,
            imageUrl: item.product.images?.[0]?.url || null,
          })),
        });

        if (pricing.appliedCouponId) {
          await this.recordCouponUsage(tx, pricing.appliedCouponId, userId, order.id, resolvedEmail);
        }

        return {
          message: 'Order created successfully',
          order,
        };
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('[Order Error]', error);
      throw new BadRequestException('Failed to process order. Please try again.');
    }
  }

  private async deductInventory(tx: Prisma.TransactionClient, items: any[]) {
    for (const item of items) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        select: { id: true, inventoryQuantity: true, inventoryPolicy: true, title: true },
      });

      if (!variant) {
        throw new BadRequestException(
          `Product "${item.product.title} - ${item.variant?.title}" does not exist`,
        );
      }

      if (variant.inventoryPolicy === 'DENY') {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: item.variantId,
            inventoryQuantity: { gte: item.quantity },
          },
          data: { inventoryQuantity: { decrement: item.quantity } },
        });

        if (updated.count !== 1) {
          const latestVariant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { inventoryQuantity: true },
          });
          const remaining = latestVariant?.inventoryQuantity ?? 0;
          throw new BadRequestException(
            `Insufficient stock for "${item.product.title} - ${item.variant?.title || variant.title}". Remaining: ${remaining}`,
          );
        }

        continue;
      }

      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { inventoryQuantity: { decrement: item.quantity } },
      });
    }
  }

  private async createOrderRecord(
    tx: Prisma.TransactionClient,
    cart: any,
    dto: CreateOrderDto,
    userId: string | undefined,
    resolvedEmail: string,
    pricing: {
      subtotal: number;
      shippingCost: number;
      shippingMethodName: string;
      discount: number;
      appliedCouponId?: string;
      total: number;
    },
    finalAddressId?: string,
  ) {
    const orderNumber = `LUMI-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const orderPhone = cart.user?.phone || dto.newShippingAddress?.phone || null;

    return tx.order.create({
      data: {
        orderNumber,
        userId,
        email: resolvedEmail,
        phone: orderPhone,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
        fulfillmentStatus: FulfillmentStatus.UNFULFILLED,
        subtotal: pricing.subtotal,
        shippingCost: pricing.shippingCost,
        discount: pricing.discount,
        total: pricing.total,
        discountCode: dto.couponCode,
        couponId: pricing.appliedCouponId,
        shippingMethod: dto.shippingMethodCode,
        shippingMethodName: pricing.shippingMethodName,
        shippingAddressId: finalAddressId,
        paymentMethod: dto.paymentMethod,
        customerNote: dto.customerNote,
      },
    });
  }

  private async recordCouponUsage(
    tx: Prisma.TransactionClient,
    couponId: string,
    userId: string | undefined,
    orderId: string,
    email: string,
  ) {
    const coupon = await tx.coupon.findUnique({
      where: { id: couponId },
      select: { usageLimit: true, usageLimitPerUser: true },
    });

    if (!coupon) {
      throw new BadRequestException('Invalid coupon');
    }

    const couponClaim = await tx.coupon.updateMany({
      where: {
        id: couponId,
        ...(coupon.usageLimit ? { usedCount: { lt: coupon.usageLimit } } : {}),
      },
      data: { usedCount: { increment: 1 } },
    });

    if (couponClaim.count !== 1) {
      throw new BadRequestException('Coupon usage limit has been reached');
    }

    if (coupon.usageLimitPerUser) {
      const userUsages = await tx.couponUsage.count({
        where: {
          couponId,
          ...(userId ? { userId } : { email }),
        },
      });

      if (userUsages >= coupon.usageLimitPerUser) {
        throw new BadRequestException('Coupon usage limit per customer has been reached');
      }
    }

    await tx.couponUsage.create({
      data: {
        couponId,
        userId,
        orderId,
        email,
      },
    });
  }

  private async safeInvalidateCartCache(cartId: string, userId?: string, sessionId?: string | null) {
    try {
      await this.cartService.invalidateCartCache(cartId, userId, sessionId || undefined);
      console.log(`[Order] Successfully invalidated Redis cache for cart: ${cartId}`);
    } catch (redisErr) {
      console.warn(`[Order] Failed to invalidate cart Redis cache: ${redisErr instanceof Error ? redisErr.message : String(redisErr)}`);
    }
  }

  /**
   * List orders (Admin/Staff).
   */
  async findAll(query: OrderQueryDto) {
    const { page = 1, limit = 10, status, paymentStatus, search, userId } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (userId) where.userId = userId;
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          shippingAddress: true,
          user: {
            select: { name: true, email: true, avatar: true },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Order detail.
   */
  async findOne(id: string, userId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        shippingAddress: true,
        billingAddress: true,
        user: {
          select: { id: true, name: true, email: true, phone: true, avatar: true },
        },
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    if (userId && order.userId !== userId) {
      throw new ForbiddenException('Forbidden order');
    }

    return order;
  }

  /**
   * Track order by order number and email.
   */
  async trackOrder(orderNumber: string, email?: string, userId?: string) {
    if (!email && !userId) {
      throw new BadRequestException('Email is required to track guest orders');
    }

    const order = await this.prisma.order.findFirst({
      where: {
        orderNumber,
        ...(userId
          ? { userId }
          : { email: { equals: email, mode: 'insensitive' } }),
      },
      include: {
        items: true,
        shippingAddress: true,
        billingAddress: true,
      },
    });

    if (!order) throw new NotFoundException('No matching order found');

    return order;
  }

  /**
   * Update order status.
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    // TODO: Send an email notification when the status changes.
    return this.prisma.order.update({
      where: { id },
      data: dto,
      include: {
        items: true,
        user: true,
      },
    });
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus, transactionId?: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    return this.prisma.order.update({
      where: { id },
      data: {
        paymentStatus,
        transactionId,
        ...(paymentStatus === PaymentStatus.PAID && { paidAt: new Date() }),
      },
      include: { items: true, user: true, shippingAddress: true },
    });
  }

  async updateTracking(
    id: string,
    dto: { trackingNumber?: string; trackingUrl?: string; trackingCompany?: string },
  ) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    return this.prisma.order.update({
      where: { id },
      data: {
        trackingNumber: dto.trackingNumber,
        trackingUrl: dto.trackingUrl,
        staffNote: dto.trackingCompany
          ? [order.staffNote, `Carrier: ${dto.trackingCompany}`].filter(Boolean).join('\n')
          : order.staffNote,
      },
      include: { items: true, user: true, shippingAddress: true },
    });
  }

  async cancel(id: string, userId: string, reason?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true, customerNote: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Forbidden order');
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      const cancelClaim = await tx.order.updateMany({
        where: {
          id,
          userId,
          status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] },
        },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          customerNote: reason
            ? [order.customerNote, `Cancel reason: ${reason}`].filter(Boolean).join('\n')
            : order.customerNote,
        },
      });

      if (cancelClaim.count !== 1) {
        throw new BadRequestException('Order cannot be cancelled');
      }

      const items = await tx.orderItem.findMany({ where: { orderId: id } });
      for (const item of items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { inventoryQuantity: { increment: item.quantity } },
        });
      }

      return tx.order.findUnique({
        where: { id },
        include: { items: true, shippingAddress: true },
      });
    });
  }

  /**
   * Order summary.
   */
  async getSummary() {
    const [totalOrders, pendingOrders, totalRevenue] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.aggregate({
        where: { paymentStatus: PaymentStatus.PAID },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      totalRevenue: totalRevenue._sum.total || 0,
    };
  }
}
