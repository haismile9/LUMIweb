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
          id: 'sepay',
          name: 'Chuyển khoản ngân hàng (VietQR)',
          description: 'Chuyển khoản qua mã VietQR',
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
    
    // Luôn redirect thẳng về trang chi tiết đơn hàng để hiển thị QR code
    const orderSuccessUrl = `${frontendUrl}/order-success/${encodeURIComponent(order.orderNumber)}`;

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

    if (method === 'SEPAY' || method === 'COD') {
      // Trả về chung 1 URL vì Frontend sẽ handle chung
      return { success: true, checkoutURL: orderSuccessUrl };
    }

    throw new BadRequestException(`Unsupported payment method: ${method}`);
  }
}
