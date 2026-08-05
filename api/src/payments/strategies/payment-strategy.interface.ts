import { Order, Payment } from '@prisma/client';

export interface InitiatePaymentResult {
  success: boolean;
  checkoutURL?: string;
  qrCode?: string;
  requiresWebhook: boolean;
  payment: Payment;
}

export interface PaymentStrategy {
  initiate(order: Order): Promise<InitiatePaymentResult>;
}
