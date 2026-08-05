import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma, OrderStatus, PaymentStatus, FulfillmentStatus } from '@prisma/client';

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getUserEmail(userId: string, tx?: Prisma.TransactionClient): Promise<string | null> {
    const client = tx || this.prisma;
    const user = await client.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    return user?.email || null;
  }

  async getShippingMethodByCode(code: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.shippingMethod.findUnique({
      where: { code },
    });
  }

  async getOrderById(id: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.findUnique({
      where: { id },
      include: {
        items: true,
        shippingAddress: true,
        billingAddress: true,
        user: {
          select: { id: true, name: true, email: true, phone: true, avatar: true },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getOrderByIdSimple(id: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.findUnique({
      where: { id },
    });
  }

  async getOrderByIdForCancel(id: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.findUnique({
      where: { id },
      select: { id: true, userId: true, email: true, status: true, cancelTokenHash: true },
    });
  }

  async getOrderItemsByOrderId(orderId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.orderItem.findMany({
      where: { orderId },
    });
  }

  async findOrders(query: any, skip: number, take: number, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.findMany({
      where: query,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        shippingAddress: true,
        user: {
          select: { name: true, email: true, avatar: true },
        },
      },
    });
  }

  async countOrders(query: any, tx?: Prisma.TransactionClient): Promise<number> {
    const client = tx || this.prisma;
    return client.order.count({ where: query });
  }

  async trackOrder(orderNumber: string, userId?: string, email?: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.findFirst({
      where: {
        orderNumber,
        ...(userId
          ? { userId }
          : { email: { equals: email, mode: 'insensitive' as Prisma.QueryMode } }),
      },
      include: {
        items: true,
        shippingAddress: true,
        billingAddress: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async updateOrder(id: string, data: Prisma.OrderUpdateInput, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.update({
      where: { id },
      data,
      include: {
        items: true,
        user: true,
        shippingAddress: true,
      },
    });
  }

  async updateManyOrders(where: Prisma.OrderWhereInput, data: Prisma.OrderUpdateInput, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.order.updateMany({
      where,
      data,
    });
  }

  async getOrderSummary(tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    const [totalOrders, pendingOrders, totalRevenue] = await Promise.all([
      client.order.count(),
      client.order.count({ where: { status: OrderStatus.PENDING } }),
      client.order.aggregate({
        where: { paymentStatus: PaymentStatus.PAID },
        _sum: { total: true },
      }),
    ]);
    return { totalOrders, pendingOrders, totalRevenue: totalRevenue._sum.total || 0 };
  }

  // --- Transactional specific methods for Checkout ---

  async claimCart(cartId: string, tx: Prisma.TransactionClient) {
    return tx.cart.updateMany({
      where: {
        id: cartId,
        status: 'ACTIVE',
      },
      data: {
        status: 'CONVERTED',
        sessionId: null,
      },
    });
  }

  async deductInventory(items: any[], tx: Prisma.TransactionClient) {
    for (const item of items) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        select: { id: true, inventoryQuantity: true, inventoryPolicy: true, title: true },
      });

      if (!variant) {
        throw new BadRequestException(`Product "${item.product.title} - ${item.variant?.title}" does not exist`);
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
          throw new BadRequestException(`Insufficient stock for "${item.product.title} - ${item.variant?.title || variant.title}". Remaining: ${remaining}`);
        }
        continue;
      }

      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { inventoryQuantity: { decrement: item.quantity } },
      });
    }
  }

  async restoreInventory(items: any[], tx: Prisma.TransactionClient) {
    for (const item of items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { inventoryQuantity: { increment: item.quantity } },
      });
    }
  }

  async createAddress(data: Prisma.AddressUncheckedCreateInput, tx: Prisma.TransactionClient) {
    if (data.userId && data.isDefault === undefined) {
      const existingCount = await tx.address.count({ where: { userId: data.userId } });
      data.isDefault = existingCount === 0;
    }
    return tx.address.create({ data });
  }

  async createOrder(data: Prisma.OrderUncheckedCreateInput, tx: Prisma.TransactionClient) {
    return tx.order.create({ data });
  }

  async createOrderItems(data: Prisma.OrderItemCreateManyInput[], tx: Prisma.TransactionClient) {
    return tx.orderItem.createMany({ data });
  }

  async recordCouponUsage(couponId: string, userId: string | undefined, orderId: string, email: string, tx: Prisma.TransactionClient) {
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

  async runTransaction<T>(callback: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(callback);
  }
}
