import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { Order, Payment } from '@prisma/client';
import { PaymentStrategy, InitiatePaymentResult } from './payment-strategy.interface';

@Injectable()
export class VietQrSePayStrategy implements PaymentStrategy {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async initiate(order: Order): Promise<InitiatePaymentResult> {
    const amount = Number(order.total);
    const content = order.orderNumber; // Using orderNumber as the transfer content
    
    // Hardcoded for now, but should ideally come from ConfigService
    const bankAcc = '28833577';
    const bankCode = 'ACB';
    const accountName = 'LUMI';
    
    // SePay qr generation via img.vietqr.io
    const qrUrl = `https://img.vietqr.io/image/${bankCode}-${bankAcc}-compact.jpg?amount=${amount}&addInfo=${content}&accountName=${accountName}`;
    
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const paymentUrl = `${frontendUrl}/payment/${encodeURIComponent(order.orderNumber)}`;

    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'SEPAY',
        status: 'PENDING',
        amount: order.total,
        qrCode: qrUrl,
      },
    });

    return { 
      success: true, 
      checkoutURL: paymentUrl,
      qrCode: qrUrl,
      requiresWebhook: true,
      payment,
    };
  }
}
