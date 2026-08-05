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

  async updatePaymentStatus(paymentId: string, status: 'PAID' | 'PARTIALLY_PAID', reference: string) {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status,
        sepayReference: reference,
        paidAt: status === 'PAID' ? new Date() : null,
      },
    });
  }

  async updateOrderPaymentStatus(orderId: string, status: 'PAID' | 'PARTIALLY_PAID', transactionId: string) {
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
