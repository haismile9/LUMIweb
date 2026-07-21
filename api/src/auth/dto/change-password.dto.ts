import { IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * POST /auth/change-password
 * Yêu cầu: User đã đăng nhập (JwtAuthGuard)
 * → Compare User.password với currentPassword
 * → Cập nhật User.password
 * → Revoke toàn bộ RefreshToken của user trừ session hiện tại
 */
export class ChangePasswordDto {
  /**
   * Mật khẩu hiện tại để xác minh danh tính
   * Schema: compare với User.password (bcrypt)
   */
  @ApiProperty({
    example: 'OldPassword123!',
    description: 'Mật khẩu hiện tại',
  })
  @IsString()
  currentPassword: string;

  @ApiProperty({
    example: 'NewPassword123!',
    description: 'Mật khẩu mới',
  })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự' })
  @MaxLength(32, { message: 'Mật khẩu không được quá 32 ký tự' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&._-])/, {
    message: 'Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt',
  })
  newPassword: string;

  @ApiProperty({
    example: 'NewPassword123!',
    description: 'Xác nhận mật khẩu mới',
  })
  @IsString()
  confirmPassword: string;
}