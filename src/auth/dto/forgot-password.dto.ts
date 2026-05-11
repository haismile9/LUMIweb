import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * POST /auth/forgot-password
 * → Tạo reset token lưu vào Redis
 * → Gửi email chứa link reset
 */
export class ForgotPasswordDto {
  @ApiProperty({
    example: 'nguyenvana@gmail.com',
    description: 'Email tài khoản cần reset mật khẩu',
  })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;
}