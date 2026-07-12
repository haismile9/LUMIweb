import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductRepository } from './repositories/products.repository';
import { VariantRepository } from './repositories/variants.repository';
import { ProductMapper } from './mappers/products.mapper';

@Module({
  controllers: [ProductsController],
  providers: [
    ProductsService,
    ProductRepository,
    VariantRepository,
    ProductMapper,
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
