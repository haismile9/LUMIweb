import { Module } from '@nestjs/common';
import { CollectionsService } from './collections.service';
import { CollectionsController } from './collections.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CollectionsRepository } from './repositories/collections.repository';
import { CollectionsMapper } from './mappers/collections.mapper';

@Module({
  imports: [PrismaModule],
  controllers: [CollectionsController],
  providers: [CollectionsService, CollectionsRepository, CollectionsMapper],
  exports: [CollectionsService, CollectionsRepository],
})
export class CollectionsModule {}
