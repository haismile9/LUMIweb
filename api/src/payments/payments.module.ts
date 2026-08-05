import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentsRepository } from './repositories/payments.repository';
import { BullModule } from '@nestjs/bullmq';
import { PaymentContext } from './payment-context';
import { CashPaymentStrategy } from './strategies/cash.strategy';
import { VietQrSePayStrategy } from './strategies/sepay.strategy';

@Module({
  imports: [
    PrismaModule, 
    ConfigModule,
    BullModule.registerQueue({
      name: 'order-expire',
    }),
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService, 
    PaymentsRepository,
    PaymentContext,
    CashPaymentStrategy,
    VietQrSePayStrategy,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
