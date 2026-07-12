import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CartRepository } from './repositories/cart.repository';
import { CartCacheService } from './services/cart-cache.service';
import { CartMapper } from './mappers/cart.mapper';

@Module({
  imports: [PrismaModule],
  controllers: [CartController],
  providers: [CartService, CartRepository, CartCacheService, CartMapper],
  exports: [CartService],
})
export class CartModule {}
