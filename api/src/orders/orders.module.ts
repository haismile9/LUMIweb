import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CouponsModule } from '../coupons/coupons.module';
import { CartModule } from '../cart/cart.module';
import { OrdersRepository } from './repositories/orders.repository';
import { OrderExpireProcessor } from './processors/order-expire.processor';
import { OrderSweepCron } from './cron/order-sweep.cron';

@Module({
  imports: [
    PrismaModule, 
    CouponsModule, 
    CartModule,
    BullModule.registerQueue({
      name: 'order-expire',
    }),
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersRepository, OrderExpireProcessor, OrderSweepCron],
  exports: [OrdersService],
})
export class OrdersModule {}
