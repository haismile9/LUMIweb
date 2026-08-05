import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CouponsService } from '../coupons/coupons.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderStatus, PaymentStatus, FulfillmentStatus, Prisma, CancelReason, UserRole } from '@prisma/client';
import { CartService } from '../cart/cart.service';
import { OrdersRepository } from './repositories/orders.repository';
import crypto from 'crypto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly ordersRepository: OrdersRepository,
    private readonly couponsService: CouponsService,
    private readonly cartService: CartService,
    @InjectQueue('order-expire') private readonly expireQueue: Queue,
  ) {}

  /**
   * Create a new order from an existing cart.
   */
  async create(dto: CreateOrderDto, userId?: string, email?: string, sessionId?: string) {
    // Pass both userId and sessionId to resolveCart so it can access either user's cart or session's cart
    const cart = await this.resolveCart(dto.cartId, userId, sessionId);

    this.validateCartState(cart);

    const resolvedEmail = await this.resolveEmail(dto.email, email, userId, cart);

    if (!dto.shippingAddressId && !dto.newShippingAddress) {
      throw new BadRequestException('Shipping address is required');
    }

    const pricing = await this.calculatePricing(cart, dto.shippingMethodCode, dto.couponCode, userId, resolvedEmail);
    const result = await this.runCreateOrderTransaction(cart, dto, userId, resolvedEmail, pricing);

    if (dto.paymentMethod === 'sepay') {
      await this.expireQueue.add(
        'expire-order',
        { orderId: result.order.id },
        { delay: 10 * 60 * 1000, jobId: `expire-${result.order.id}` },
      );
    }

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
      const userEmail = await this.ordersRepository.getUserEmail(userId);
      if (userEmail) return userEmail;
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
      const method = await this.ordersRepository.getShippingMethodByCode(shippingMethodCode);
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
      return await this.ordersRepository.runTransaction(async (tx) => {
        // Remove claimCart, keeping cart ACTIVE until payment completes
        // Deduct inventory first
        await this.ordersRepository.deductInventory(cart.items, tx);

        let finalAddressId = dto.shippingAddressId;
        if (dto.newShippingAddress) {
          const address = await this.ordersRepository.createAddress({
            ...dto.newShippingAddress,
            userId,
          }, tx);
          finalAddressId = address.id;
        }

        const { order, cancelToken } = await this.createOrderRecord(tx, cart, dto, userId, resolvedEmail, pricing, finalAddressId);

        await this.ordersRepository.createOrderItems(
          cart.items.map((item: any) => ({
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
          tx
        );

        if (pricing.appliedCouponId) {
          await this.ordersRepository.recordCouponUsage(pricing.appliedCouponId, userId, order.id, resolvedEmail, tx);
        }

        return {
          message: 'Order created successfully',
          order,
          cancelToken,
        };
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('[Order Error]', error);
      throw new BadRequestException('Failed to process order. Please try again.');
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

    let paymentExpiresAt: Date | null = null;
    // Timeout for online payment methods like sepay
    if (dto.paymentMethod === 'sepay' || dto.paymentMethod === 'vnpay') {
      paymentExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    }

    const cancelToken = crypto.randomBytes(16).toString('hex');
    const cancelTokenHash = crypto.createHash('sha256').update(cancelToken).digest('hex');

    const order = await this.ordersRepository.createOrder({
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
      paymentExpiresAt,
      cancelTokenHash,
    }, tx);

    return { order, cancelToken };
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
      this.ordersRepository.findOrders(where, skip, limit),
      this.ordersRepository.countOrders(where),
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
    const order = await this.ordersRepository.getOrderById(id);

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

    const order = await this.ordersRepository.trackOrder(orderNumber, userId, email);

    if (!order) throw new NotFoundException('No matching order found');

    return order;
  }

  /**
   * Update order status.
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.ordersRepository.getOrderByIdSimple(id);
    if (!order) throw new NotFoundException('Order not found');

    // TODO: Send an email notification when the status changes.
    return this.ordersRepository.updateOrder(id, dto);
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus, transactionId?: string) {
    const order = await this.ordersRepository.getOrderByIdSimple(id);
    if (!order) throw new NotFoundException('Order not found');

    return this.ordersRepository.updateOrder(id, {
      paymentStatus,
      transactionId,
      ...(paymentStatus === PaymentStatus.PAID && { paidAt: new Date() }),
    });
  }

  async updateTracking(
    id: string,
    dto: { trackingNumber?: string; trackingUrl?: string; trackingCompany?: string },
  ) {
    const order = await this.ordersRepository.getOrderByIdSimple(id);
    if (!order) throw new NotFoundException('Order not found');

    return this.ordersRepository.updateOrder(id, {
      trackingNumber: dto.trackingNumber,
      trackingUrl: dto.trackingUrl,
      staffNote: dto.trackingCompany
        ? [order.staffNote, `Carrier: ${dto.trackingCompany}`].filter(Boolean).join('\n')
        : order.staffNote,
    });
  }

  async safeCancelOrder(id: string, reason: CancelReason, note?: string) {
    return this.ordersRepository.runTransaction(async (tx) => {
      const order = await this.ordersRepository.getOrderByIdSimple(id, tx);
      if (!order) return false;

      const cancelClaim = await this.ordersRepository.updateManyOrders(
        {
          id,
          status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] },
          paymentStatus: PaymentStatus.PENDING,
        },
        {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelReason: reason,
          ...((order as any).customerNote && { customerNote: (order as any).customerNote })
        },
        tx
      );

      if (cancelClaim.count !== 1) {
        return false;
      }

      const items = await this.ordersRepository.getOrderItemsByOrderId(id, tx);
      await this.ordersRepository.restoreInventory(items, tx);

      return true;
    });
  }

  async cancel(id: string, userId?: string, role?: UserRole, cancelTokenRaw?: string, reason?: string) {
    const order = await this.ordersRepository.getOrderByIdForCancel(id);
    if (!order) throw new NotFoundException('Order not found');
    
    // Check permission
    const isAdminOrStaff = role === UserRole.ADMIN || role === UserRole.STAFF;
    if (!isAdminOrStaff) {
      if (order.userId) {
        if (order.userId !== userId) throw new ForbiddenException('Forbidden order');
      } else {
        if (!cancelTokenRaw) throw new ForbiddenException('Forbidden order');
        const hash = crypto.createHash('sha256').update(cancelTokenRaw).digest('hex');
        if (order.cancelTokenHash !== hash) throw new ForbiddenException('Forbidden order');
      }
    }
    
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled');
    }

    const cancelReason = isAdminOrStaff ? CancelReason.ADMIN_CANCELLED : CancelReason.CUSTOMER_CANCELLED;
    const success = await this.safeCancelOrder(id, cancelReason, reason);

    if (!success) {
      throw new BadRequestException('Order cannot be cancelled (maybe it is already cancelled or paid)');
    }

    return this.ordersRepository.getOrderById(id);
  }

  /**
   * Order summary.
   */
  async getSummary() {
    return this.ordersRepository.getOrderSummary();
  }
}
