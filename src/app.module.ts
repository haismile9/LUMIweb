import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RedisModule } from '@nestjs-modules/ioredis';
import { APP_GUARD } from '@nestjs/core';
import { AtGuard } from './common/guards/at.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { MailModule } from './mail/mail.module';
import { CollectionsModule } from './collections/collections.module';
import { CartModule } from './cart/cart.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { StatsModule } from './stats/stats.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    
    RedisModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'single',
        url: configService.get<string>('REDIS_URL') || 'redis://localhost:6379',
        options: {
          family: 4,
          lazyConnect: true,
          retryStrategy: (times) => Math.min(times * 100, 3000),
          maxRetriesPerRequest: null,
        },
        onClientCreated: (client) => {
          client.on('connect', () => {
            console.log('✅ Redis: Connected successfully');
          });
          client.on('error', (err) => {
            if (err.message.includes('ECONNREFUSED')) {
              console.warn('⚠️  Redis: Connection refused. (Check if Redis is running)');
            } else {
              console.error('❌ Redis Error:', err.message);
            }
          });
        },
      }),
      inject: [ConfigService],
    }),

    PrismaModule, 
    AuthModule,
    MailModule,
    CollectionsModule,
    CartModule,
    ProductsModule,
    CategoriesModule,
    StatsModule,
    StorageModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: AtGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
