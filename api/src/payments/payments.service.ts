import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentsRepository } from './repositories/payments.repository';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SePayWebhookDto } from './dto/sepay-webhook.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly paymentsRepository: PaymentsRepository,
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

  async create(dto: CreatePaymentDto) {
    const { orderId, method } = dto;
    const methodUpper = method.toUpperCase();

    const order = await this.paymentsRepository.findOrderById(orderId);
    if (!order) throw new NotFoundException('Order not found');

    if (order.paymentStatus === 'PAID') {
      throw new BadRequestException('Order is already paid');
    }

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const paymentUrl = `${frontendUrl}/payment/${encodeURIComponent(order.orderNumber)}`;

    await this.paymentsRepository.updateOrderPaymentMethod(orderId, methodUpper);

    if (methodUpper === 'SEPAY' || methodUpper === 'COD') {
      return { success: true, checkoutURL: paymentUrl };
    }

    throw new BadRequestException(`Unsupported payment method: ${methodUpper}`);
  }

  async handleSePayWebhook(dto: SePayWebhookDto) {
    // 0. Only process incoming transfers (transferType === 'in')
    if (dto.transferType !== 'in') {
      return { success: true, message: 'Ignored non-incoming transfer' };
    }

    // 1. Extract Order Number from transfer content
    // Expecting order number format like LUMI-2026-B97AF272
    const orderNumberMatch = dto.content.match(/LUMI-\d{4}-[A-Z0-9]+/i);
    if (!orderNumberMatch) {
      console.warn(`[SePay Webhook] No order number found in content: ${dto.content}`);
      return { success: true, message: 'No matching order format found in content' };
    }

    const orderNumber = orderNumberMatch[0].toUpperCase();

    // 2. Find Order
    const order = await this.paymentsRepository.findOrderByNumber(orderNumber);
    if (!order) {
      console.warn(`[SePay Webhook] Order not found: ${orderNumber}`);
      return { success: true, message: 'Order not found' };
    }

    // 3. Idempotency Check using SePay's unique `id`
    // Convert SePay ID to string to match Prisma's transactionId field type
    const sepayTransactionId = String(dto.id);
    if (order.transactionId === sepayTransactionId) {
      return { success: true, message: 'Transaction already processed' };
    }
    
    // Also, if the order is already PAID by some other means, we might want to just log it
    if (order.paymentStatus === 'PAID') {
      console.warn(`[SePay Webhook] Order ${orderNumber} is already PAID but received a new transfer ${sepayTransactionId}`);
      return { success: true, message: 'Order already paid by another transaction' };
    }

    // 4. Amount Matching
    // Convert order.total to a number for comparison
    const orderTotal = Number(order.total);
    if (dto.transferAmount >= orderTotal) {
      // Fully paid
      await this.paymentsRepository.updateOrderPaymentStatus(order.id, 'PAID', sepayTransactionId);
      return { success: true, message: 'Order marked as PAID' };
    } else {
      // Partially paid - flag this
      await this.paymentsRepository.updateOrderPaymentStatus(order.id, 'PARTIALLY_PAID', sepayTransactionId);
      console.warn(`[SePay Webhook] Partial payment for ${orderNumber}. Expected: ${orderTotal}, Received: ${dto.transferAmount}`);
      return { success: true, message: 'Order marked as PARTIALLY_PAID' };
    }
  }
}
