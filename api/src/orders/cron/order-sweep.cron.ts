import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders.service';
import { CancelReason } from '@prisma/client';

@Injectable()
export class OrderSweepCron {
  private readonly logger = new Logger(OrderSweepCron.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
  ) {}

  // Sweep every 5 minutes
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleExpiredOrders() {
    this.logger.log('Running Order Sweep Cron Job...');

    const now = new Date();
    // Find all PENDING orders whose paymentExpiresAt is in the past
    const expiredOrders = await this.prisma.order.findMany({
      where: {
        status: 'PENDING',
        paymentStatus: 'PENDING',
        paymentExpiresAt: {
          lt: now,
        },
      },
      select: { id: true, orderNumber: true },
    });

    if (expiredOrders.length === 0) {
      this.logger.log('No expired orders found.');
      return;
    }

    this.logger.log(`Found ${expiredOrders.length} expired orders. Sweeping...`);

    for (const order of expiredOrders) {
      try {
        const success = await this.ordersService.safeCancelOrder(
          order.id, 
          CancelReason.PAYMENT_EXPIRED, 
          'Hệ thống quét dọn tự động hủy đơn do quá hạn thanh toán'
        );
        if (success) {
          this.logger.log(`Successfully swept and cancelled order ${order.orderNumber}`);
        } else {
          this.logger.log(`Failed to sweep order ${order.orderNumber} (possibly already processed)`);
        }
      } catch (err) {
        this.logger.error(`Error sweeping order ${order.orderNumber}:`, err);
      }
    }
    
    this.logger.log('Order Sweep Cron Job finished.');
  }
}
