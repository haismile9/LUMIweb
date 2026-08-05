import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PaymentsRepository } from './repositories/payments.repository';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SePayWebhookDto } from './dto/sepay-webhook.dto';
import { PaymentContext } from './payment-context';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    private readonly configService: ConfigService,
    private readonly paymentContext: PaymentContext,
    @InjectQueue('order-expire') private readonly expireQueue: Queue,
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

    await this.paymentsRepository.updateOrderPaymentMethod(orderId, methodUpper);

    // Use Payment Context (Strategy Pattern)
    return this.paymentContext.initiate(methodUpper, order);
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
    const sepayTransactionId = String(dto.id);
    
    // Check if Payment record already exists for this transaction
    const existingPayment = await this.paymentsRepository.findPaymentBySepayReference(sepayTransactionId);
    if (existingPayment) {
      return { success: true, message: 'Transaction already processed' };
    }
    
    // Find the pending payment record for this order
    const paymentRecord = await this.paymentsRepository.findPaymentByOrderId(order.id);
    if (!paymentRecord) {
      console.warn(`[SePay Webhook] No Payment record found for order ${order.id}`);
      return { success: true, message: 'No payment record found' };
    }

    // 4. Amount Matching
    const orderTotal = Number(order.total);
    if (dto.transferAmount >= orderTotal) {
      // Fully paid or Overpaid
      const result = await this.paymentsRepository.handleWebhookSuccess(
        order.id, 
        paymentRecord.id, 
        sepayTransactionId, 
        dto.transferAmount, 
        dto
      );
      
      if (!result.success) {
        console.warn(`[SePay Webhook] Order ${order.id} was already cancelled/paid. Created ORPHANED payment ${sepayTransactionId}. Refund required.`);
        return { success: true, message: 'Order was cancelled, created ORPHANED payment' };
      }
      
      // Optionally remove the expire job
      await this.expireQueue.remove(`expire-${order.id}`).catch(() => {
        // ignore errors if job already processed or not found
      });
      
      return { success: true, message: 'Order marked as PAID' };
    } else {
      // Failed - Amount does not match (Underpaid)
      await this.paymentsRepository.updatePaymentStatus(paymentRecord.id, 'FAILED', sepayTransactionId);
      await this.paymentsRepository.updateOrderPaymentStatus(order.id, 'FAILED', sepayTransactionId);
      console.warn(`[SePay Webhook] Invalid amount for ${orderNumber}. Expected: ${orderTotal}, Received: ${dto.transferAmount}`);
      return { success: true, message: 'Order marked as FAILED due to invalid amount' };
    }
  }
}
