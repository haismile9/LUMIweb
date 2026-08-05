import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOrderById(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
    });
  }

  async findOrderByNumber(orderNumber: string) {
    return this.prisma.order.findUnique({
      where: { orderNumber },
    });
  }

  async updateOrderPaymentMethod(orderId: string, method: string) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        paymentMethod: method.toLowerCase(),
        paymentData: {
          provider: method,
          status: 'CREATED',
          createdAt: new Date().toISOString(),
        },
      },
    });
  }

  async findPaymentBySepayReference(reference: string) {
    return this.prisma.payment.findUnique({
      where: { sepayReference: reference },
    });
  }

  async findPaymentByOrderId(orderId: string) {
    return this.prisma.payment.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updatePaymentStatus(paymentId: string, status: 'PAID' | 'FAILED', reference: string) {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status,
        sepayReference: reference,
        paidAt: status === 'PAID' ? new Date() : null,
      },
    });
  }

  async handleWebhookSuccess(orderId: string, paymentId: string, transactionId: string, transferAmount: number, dto: any) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Symmetric conditional update for Order
      const result = await tx.order.updateMany({
        where: { id: orderId, status: { in: ['PENDING', 'CONFIRMED'] } },
        data: {
          paymentStatus: 'PAID',
          status: 'PROCESSING',
          transactionId: transactionId,
          paidAt: new Date(),
        },
      });

      if (result.count === 0) {
        // Order is no longer valid (e.g. cancelled) -> ORPHANED payment
        await tx.payment.create({
          data: {
            orderId,
            method: 'SEPAY',
            status: 'ORPHANED',
            amount: transferAmount,
            sepayReference: transactionId,
            transactionData: dto,
          }
        });
        return { success: false, reason: 'ORPHANED' };
      }

      // 2. Update existing pending Payment record
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'PAID',
          amount: transferAmount, // Update to actual transferred amount (for overpay)
          sepayReference: transactionId,
          paidAt: new Date(),
          transactionData: dto,
        },
      });

      return { success: true };
    });
  }

  async updateOrderPaymentStatus(orderId: string, status: 'PAID' | 'FAILED', transactionId: string) {
    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: status,
        transactionId: transactionId,
        paidAt: status === 'PAID' ? new Date() : null,
      },
    });
  }
}
