import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  getMethods() {
    return {
      methods: [
        {
          id: 'cod',
          name: 'Thanh toán khi nhận hàng',
          description: 'Trả tiền mặt khi nhận hàng',
          icon: 'cod',
          available: true,
        },
        {
          id: 'vnpay',
          name: 'VNPay',
          description: 'Thanh toán qua VNPay',
          icon: 'vnpay',
          available: true,
        },
        {
          id: 'momo',
          name: 'MoMo',
          description: 'Thanh toán qua ví MoMo',
          icon: 'momo',
          available: true,
        },
        {
          id: 'sepay',
          name: 'SePay',
          description: 'Thanh toán qua SePay',
          icon: 'sepay',
          available: true,
        },
      ],
    };
  }

  async create(dto: any) {
    const orderId = dto.orderId;
    const method = String(dto.method || '').toUpperCase();
    if (!orderId || !method) {
      throw new BadRequestException('Order ID and payment method are required');
    }

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    if (order.paymentStatus === 'PAID') {
      throw new BadRequestException('Order is already paid');
    }

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const resultUrl = `${frontendUrl}/checkout/result?status=processing&method=${method.toLowerCase()}&orderNumber=${encodeURIComponent(order.orderNumber)}`;

    await this.prisma.order.update({
      where: { id: order.id },
      data: {
        paymentMethod: method.toLowerCase(),
        paymentData: {
          provider: method,
          status: 'CREATED',
          createdAt: new Date().toISOString(),
        },
      },
    });

    if (method === 'VNPAY') {
      return { success: true, paymentUrl: resultUrl };
    }

    if (method === 'MOMO') {
      return { success: true, payUrl: resultUrl, deeplink: resultUrl, qrCodeUrl: resultUrl };
    }

    if (method === 'SEPAY') {
      return { success: true, checkoutURL: resultUrl, fields: {} };
    }

    throw new BadRequestException(`Unsupported payment method: ${method}`);
  }
}
