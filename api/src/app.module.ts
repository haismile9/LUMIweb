import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RedisModule } from '@nestjs-modules/ioredis';
import { BullModule } from '@nestjs/bullmq';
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
import { UsersModule } from './users/users.module';
import { OrdersModule } from './orders/orders.module';
import { CouponsModule } from './coupons/coupons.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ShippingMethodsModule } from './shipping-methods/shipping-methods.module';
import { ShippingZonesModule } from './shipping-zones/shipping-zones.module';
import { LocationsModule } from './locations/locations.module';
import { PagesModule } from './pages/pages.module';
import { WishlistModule } from './wishlist/wishlist.module';
import { AddressesModule } from './addresses/addresses.module';
import { SettingsModule } from './settings/settings.module';
import { PaymentsModule } from './payments/payments.module';

import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),

    RedisModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'single',
        url: configService.get<string>('REDIS_URL') || 'redis://localhost:6379',
        options: {
          family: 4,
          lazyConnect: true,
          retryStrategy: (times) => Math.min(times * 100, 3000),
          maxRetriesPerRequest: null,
          connectTimeout: 10000,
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

    BullModule.forRootAsync({
      useFactory: async (configService: ConfigService) => {
        const redisUrl = configService.get<string>('REDIS_URL') || 'redis://localhost:6379';
        const url = new URL(redisUrl);
        return {
          connection: {
            host: url.hostname,
            port: parseInt(url.port) || 6379,
            password: url.password || undefined,
            username: url.username || undefined,
            db: url.pathname ? parseInt(url.pathname.substring(1)) || 0 : 0,
          },
        };
      },
      inject: [ConfigService],
    }),

    PrismaModule,
    AuthModule,
    UsersModule,
    MailModule,
    CollectionsModule,
    CartModule,
    ProductsModule,
    CategoriesModule,
    StatsModule,
    StorageModule,
    OrdersModule,
    CouponsModule,
    ReviewsModule,
    LocationsModule,
    ShippingMethodsModule,
    ShippingZonesModule,
    PagesModule,
    WishlistModule,
    AddressesModule,
    SettingsModule,
    PaymentsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: AtGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule { }
