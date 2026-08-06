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
    
    // Configuration for VietinBank business account
    const bankCode = 'VietinBank';
    const bankAcc = '106887196096';
    const accountName = encodeURIComponent('HO KINH DOANH CUA HANG MAT KINH LUMI');
    
    // QR generation using vietqr.app
    const qrUrl = `https://vietqr.app/img?bank=${bankCode}&acc=${bankAcc}&template=compact&amount=${amount}&des=${content}&showinfo=true&holder=${accountName}`;
    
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
