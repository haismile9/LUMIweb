import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders.service';

@Processor('order-expire')
export class OrderExpireProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderExpireProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
  ) {
    super();
  }

  async process(job: Job<{ orderId: string }>) {
    const { orderId } = job.data;
    this.logger.log(`Processing expiration for order: ${orderId}`);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      this.logger.warn(`Order ${orderId} not found, skipping expiration.`);
      return;
    }

    if (order.paymentStatus !== 'PENDING' || order.status !== 'PENDING') {
      this.logger.log(`Order ${orderId} is no longer PENDING (status: ${order.status}, payment: ${order.paymentStatus}). Skipping expiration.`);
      return;
    }

    try {
      // Because ordersService.cancel expects a userId, we might need a system-level cancel,
      // but in this case, we can just use the internal cancel logic or create a dedicated system cancel method.
      // Wait, cancel in OrdersService: `async cancel(id: string, userId: string, reason?: string)`
      // Let's create an admin/system cancel if we pass 'SYSTEM' or null.
      // Actually, we can just use Prisma here since we have it, or modify OrdersService to allow system cancellation.
      // Let's modify OrdersService to accept `userId?: string` (make it optional or 'SYSTEM' bypass).
      // For now, I'll invoke the repository logic directly to avoid OrdersService's userId restriction.
      
      this.logger.log(`Cancelling order ${orderId} due to payment expiration.`);
      await this.prisma.$transaction(async (tx) => {
        // 1. Update order status
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            customerNote: [order.customerNote, `Hệ thống tự động hủy đơn do quá hạn thanh toán SePay`].filter(Boolean).join('\n'),
          },
        });

        // 2. Restore inventory
        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { inventoryQuantity: { increment: item.quantity } },
          });
        }
      });
      this.logger.log(`Successfully auto-cancelled order ${orderId} and restored inventory.`);
    } catch (error) {
      this.logger.error(`Failed to cancel expired order ${orderId}:`, error);
      throw error;
    }
  }
}
