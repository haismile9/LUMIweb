import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders.service';
import { CancelReason } from '@prisma/client';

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
      this.logger.log(`Cancelling order ${orderId} due to payment expiration.`);
      const success = await this.ordersService.safeCancelOrder(orderId, CancelReason.PAYMENT_EXPIRED, 'Hệ thống tự động hủy đơn do quá hạn thanh toán');
      if (success) {
        this.logger.log(`Successfully auto-cancelled order ${orderId} and restored inventory.`);
      } else {
        this.logger.log(`Order ${orderId} could not be cancelled (possibly a race condition). Skipping.`);
      }
    } catch (error) {
      this.logger.error(`Failed to cancel expired order ${orderId}:`, error);
      throw error;
    }
  }
}

