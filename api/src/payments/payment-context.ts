import { Injectable, BadRequestException } from '@nestjs/common';
import { Order } from '@prisma/client';
import { CashPaymentStrategy } from './strategies/cash.strategy';
import { VietQrSePayStrategy } from './strategies/sepay.strategy';
import { PaymentStrategy, InitiatePaymentResult } from './strategies/payment-strategy.interface';

@Injectable()
export class PaymentContext {
  private strategies: Record<string, PaymentStrategy>;

  constructor(
    private cashStrategy: CashPaymentStrategy,
    private sepayStrategy: VietQrSePayStrategy,
  ) {
    this.strategies = {
      'COD': cashStrategy,
      'SEPAY': sepayStrategy,
    };
  }

  async initiate(method: string, order: Order): Promise<InitiatePaymentResult> {
    const strategy = this.strategies[method.toUpperCase()];
    if (!strategy) {
      throw new BadRequestException(`Unsupported payment method: ${method}`);
    }
    return strategy.initiate(order);
  }
}
