import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { CartModule } from '../cart/cart.module';

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'fallback_secret', // Should be in .env
      signOptions: { expiresIn: '1h' },
    }),
    CartModule,
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
