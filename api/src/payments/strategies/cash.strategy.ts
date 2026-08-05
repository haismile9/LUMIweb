import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Order, Payment } from '@prisma/client';
import { PaymentStrategy, InitiatePaymentResult } from './payment-strategy.interface';

@Injectable()
export class CashPaymentStrategy implements PaymentStrategy {
  constructor(private prisma: PrismaService) {}

  async initiate(order: Order): Promise<InitiatePaymentResult> {
    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'CASH',
        status: 'PENDING',
        amount: order.total,
      },
    });

    return { 
      success: true, 
      requiresWebhook: false,
      payment,
    };
  }
}
