import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CouponsService } from '../coupons/coupons.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { OrderStatus, PaymentStatus, FulfillmentStatus } from '@prisma/client';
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
   * Tạo đơn hàng mới từ giỏ hàng
   */
  async create(dto: CreateOrderDto, userId?: string, email?: string, sessionId?: string) {
    const {
      cartId,
      shippingAddressId,
      newShippingAddress,
      paymentMethod,
      customerNote,
      couponCode,
      shippingMethodCode,
    } = dto;

    // 1. Lấy thông tin giỏ hàng qua CartService để tận dụng Redis cache
    console.log(`[Order] Creating order. Received cartId: ${cartId}, userId from guard: ${userId}`);
    const effectiveSessionId = userId ? undefined : sessionId;
    const cartResponse = await this.cartService.getOrCreateCart(userId, effectiveSessionId, cartId);
    const cart = cartResponse.data;

    // Log chi tiết về cart tìm thấy
    if (cart) {
      console.log(`[Order Debug] Found cart ID: ${cart.id}, items count: ${cart.items?.length}, cart.userId: ${cart.userId}`);
    }

    if (!cart) {
      console.error(`[Order Error] Cart not found: "${cartId}"`);
      const latestCarts = await this.prisma.cart.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, sessionId: true, userId: true, _count: { select: { items: true } } }
      });
      console.log('[Debug] Latest 5 carts in DB:', JSON.stringify(latestCarts, null, 2));
      throw new BadRequestException('Giỏ hàng không tồn tại');
    }

    if (!userId && (!cart.sessionId || !effectiveSessionId || cart.sessionId !== effectiveSessionId)) {
      throw new ForbiddenException('Forbidden checkout cart');
    }

    if (cart.items.length === 0) {
      console.error(`[Order Error] Cart is empty: ${cartId}`);
      throw new BadRequestException('Giỏ hàng trống');
    }

    if (cart.status === 'CONVERTED') {
      throw new BadRequestException('Giỏ hàng này đã được thanh toán');
    }

    // 2. Resolve email trước khi vào transaction (tránh extra DB call bên trong)
    let resolvedEmail = dto.email || email || cart.user?.email || '';
    if (!resolvedEmail && userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      resolvedEmail = user?.email || '';
    }

    if (!resolvedEmail) {
      throw new BadRequestException('Vui lòng cung cấp địa chỉ email để đặt hàng');
    }

    // 3. Xử lý địa chỉ giao hàng (tạo trong transaction để tránh orphan)
    let finalAddressId = shippingAddressId;
    if (!finalAddressId && !newShippingAddress) {
      throw new BadRequestException('Vui lòng cung cấp địa chỉ giao hàng');
    }

    // 4. Tính toán subtotal
    const subtotal = cart.items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    // 5. Tính phí vận chuyển
    let shippingCost = 0;
    let shippingMethodName = 'Giao hàng tiêu chuẩn';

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

    // 6. Validate và apply coupon
    let discount = 0;
    let appliedCouponId: string | undefined;

    if (couponCode) {
      try {
        const couponResult = await this.couponsService.validate(
          {
            code: couponCode,
            cartId: cart.id,
            cartItems: cart.items.map((item) => ({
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

        // FREE_SHIPPING coupon → miễn phí ship
        if (couponResult.isFreeShipping) {
          shippingCost = 0;
        }
      } catch (err) {
        throw new BadRequestException(`Mã giảm giá không hợp lệ: ${err.message}`);
      }
    }

    const total = Math.max(0, subtotal + shippingCost - discount);

    console.log(`[Order] Creating order for ${resolvedEmail}. Subtotal: ${subtotal}, Shipping: ${shippingCost}, Discount: ${discount}, Total: ${total}`);

    // 7. Tạo đơn hàng trong Transaction (bao gồm cả check tồn kho)
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // a. Kiểm tra & trừ tồn kho TRONG transaction để tránh race condition
        for (const item of cart.items) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { id: true, inventoryQuantity: true, inventoryPolicy: true, title: true }
          });

          if (!variant) {
            throw new BadRequestException(
              `Sản phẩm "${item.product.title} - ${item.variant?.title}" không tồn tại`,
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
                `Sáº£n pháº©m "${item.product.title} - ${item.variant?.title || variant?.title}" khÃ´ng Ä‘á»§ tá»“n kho. CÃ²n láº¡i: ${remaining}`,
              );
            }

            continue;
          }

          if (false) {
            const remaining = variant?.inventoryQuantity ?? 0;
            throw new BadRequestException(
              `Sản phẩm "${item.product.title} - ${item.variant?.title || variant?.title}" không đủ tồn kho. Còn lại: ${remaining}`,
            );
          }

          // Trừ tồn kho
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { inventoryQuantity: { decrement: item.quantity } },
          });
        }

        // b. Tạo bản ghi Order
        const orderNumber = `LUMI-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        
        // Resolve address inside transaction
        if (newShippingAddress) {
          const address = await tx.address.create({
            data: {
              ...newShippingAddress,
              userId,
            },
          });
          finalAddressId = address.id;
        }

        const orderPhone = cart.user?.phone || newShippingAddress?.phone || null;

        const order = await tx.order.create({
          data: {
            orderNumber,
            userId,
            email: resolvedEmail,
            phone: orderPhone,
            status: OrderStatus.PENDING,
            paymentStatus: PaymentStatus.PENDING,
            fulfillmentStatus: FulfillmentStatus.UNFULFILLED,
            subtotal,
            shippingCost,
            discount,
            total,
            discountCode: couponCode,
            couponId: appliedCouponId,
            shippingMethod: shippingMethodCode,
            shippingMethodName,
            shippingAddressId: finalAddressId,
            paymentMethod,
            customerNote,
          },
        });

        // c. Tạo Order Items (Snapshot)
        for (const item of cart.items) {
          await tx.orderItem.create({
            data: {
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
            },
          });
        }

        // d. Ghi nhận sử dụng coupon
        if (appliedCouponId) {
          await tx.coupon.update({
            where: { id: appliedCouponId },
            data: { usedCount: { increment: 1 } },
          });

          await tx.couponUsage.create({
            data: {
              couponId: appliedCouponId,
              userId,
              orderId: order.id,
              email: resolvedEmail,
            },
          });
        }

        // e. Đánh dấu giỏ hàng đã thanh toán (nếu giỏ hàng có tồn tại trong DB)
        try {
          const dbCart = await tx.cart.findUnique({ where: { id: cart.id } });
          if (dbCart) {
            await tx.cart.update({
              where: { id: cart.id },
              data: { 
                status: 'CONVERTED',
                sessionId: null, // Giải phóng sessionId để có thể tạo giỏ hàng mới cho session này
              },
            });
          } else {
            console.log(`[Order] Cart ${cart.id} not found in DB (Ghost Cart in Redis), skipping status update.`);
          }
        } catch (e) {
          console.warn(`[Order] Failed to update cart status: ${e.message}`);
        }

        return {
          message: 'Đặt hàng thành công',
          order,
        };
      });

      // Clear/Invalidate cart cache in Redis after successful order creation
      try {
        await this.cartService.invalidateCartCache(cart.id, userId, cart.sessionId);
        console.log(`[Order] Successfully invalidated Redis cache for cart: ${cart.id}`);
      } catch (redisErr) {
        console.warn(`[Order] Failed to invalidate cart Redis cache: ${redisErr instanceof Error ? redisErr.message : String(redisErr)}`);
      }

      return result;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('[Order Error]', error);
      throw new BadRequestException('Có lỗi xảy ra khi xử lý đơn hàng. Vui lòng thử lại.');
    }
  }

  /**
   * Danh sách đơn hàng (Admin/Staff)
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
   * Chi tiết đơn hàng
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

    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');

    if (userId && order.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem đơn hàng này');
    }

    return order;
  }

  /**
   * Tìm đơn hàng bằng mã và email (Theo dõi đơn hàng)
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

    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng phù hợp');

    return order;
  }

  /**
   * Cập nhật trạng thái đơn hàng
   */
  async updateStatus(id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Đơn hàng không tồn tại');

    // TODO: Gửi mail thông báo khi trạng thái thay đổi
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
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Forbidden order');
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled');
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: OrderStatus.CANCELLED,
        cancelledAt: new Date(),
        customerNote: reason
          ? [order.customerNote, `Cancel reason: ${reason}`].filter(Boolean).join('\n')
          : order.customerNote,
      },
      include: { items: true, shippingAddress: true },
    });
  }

  /**
   * Thống kê đơn hàng (Summary)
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
