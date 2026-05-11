import { IsEmail, IsString, IsOptional, IsBoolean, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class LoginDto {
  @ApiProperty({
    example: 'nguyenvana@gmail.com',
    description: 'Email đã đăng ký',
  })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Mật khẩu',
  })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu không hợp lệ' })
  password: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Ghi nhớ đăng nhập (30 ngày thay vì 1 ngày)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean = false;
}