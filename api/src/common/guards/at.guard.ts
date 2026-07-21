import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class AtGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromRequest(request);

    const isDevelopment = process.env.NODE_ENV !== 'production';

    if (isDevelopment) {
      console.log(`[AtGuard] Route: ${request.method} ${request.url}, isPublic: ${isPublic}, token found: ${!!token}`);
      if (!token) {
        console.log('[AtGuard] Cookies received:', JSON.stringify(request.cookies));
      }
    }

    // Nếu không có token VÀ là route Public -> Cho qua luôn
    if (!token && isPublic) return true;

    // Nếu không có token NHƯNG là route Private -> Chặn lại
    if (!token && !isPublic) {
      throw new UnauthorizedException('Access token missing');
    }

    try {
      // Cố gắng xác thực token (cho cả Public và Private)
      const payload = await this.jwtService.verifyAsync(token!);
      
      request['user'] = {
        id: payload.sub || payload.id,
        email: payload.email,
        role: payload.role,
      };
      
      return true;
    } catch (error) {
      // Nếu là route Public nhưng token sai/hết hạn -> Vẫn cho qua nhưng user sẽ empty
      if (isPublic) return true;
      
      // Nếu là route Private mà token sai -> Chặn đứng
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private extractTokenFromRequest(request: Request): string | undefined {
    // 1. Check Header (Bearer Token)
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type === 'Bearer') return token;

    // 2. Check Cookie
    return request.cookies?.['lumi_at'];
  }
}
