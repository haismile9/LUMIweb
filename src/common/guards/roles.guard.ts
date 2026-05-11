import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Lấy danh sách roles yêu cầu từ decorator @Roles()
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Nếu không yêu cầu role cụ thể nào, cho phép truy cập
    if (!requiredRoles) {
      return true;
    }

    // 2. Lấy user từ request (đã được AtGuard gán vào)
    const { user } = context.switchToHttp().getRequest();

    // 3. Kiểm tra xem role của user có nằm trong danh sách yêu cầu không
    return requiredRoles.some((role) => user?.role === role);
  }
}
