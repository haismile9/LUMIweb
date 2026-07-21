import {
  IsEmail,
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class RegisterDto {
  /**
   * Schema: User.name (String?)
   * Optional trong DB nhưng nên require ở registration
   */
  @ApiProperty({
    example: 'Nguyễn Văn A',
    description: 'Họ và tên đầy đủ',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @MinLength(2, { message: 'Tên phải có ít nhất 2 ký tự' })
  @MaxLength(50, { message: 'Tên không được quá 50 ký tự' })
  @Transform(({ value }) => value?.trim())
  name: string;

  /**
   * Schema: User.email (String @unique)
   */
  @ApiProperty({
    example: 'nguyenvana@gmail.com',
    description: 'Email đăng nhập — phải là duy nhất',
  })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  /**
   * Schema: User.password (String — hashed with bcrypt)
   * Validate plain text trước khi hash
   */
  @ApiProperty({
    example: 'Password123!',
    description:
      'Mật khẩu: 8-32 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt',
    minLength: 8,
    maxLength: 32,
  })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự' })
  @MaxLength(32, { message: 'Mật khẩu không được quá 32 ký tự' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&._-])/, {
    message:
      'Mật khẩu phải có ít nhất 1 chữ hoa, 1 chữ thường, 1 số và 1 ký tự đặc biệt',
  })
  password: string;

  /**
   * Schema: User.phone (String?)
   * Validate số điện thoại VN
   */
  @ApiPropertyOptional({
    example: '0901234567',
    description: 'Số điện thoại Việt Nam (tùy chọn)',
  })
  @IsOptional()
  @Matches(/^(0|\+84)(3[2-9]|5[689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/, {
    message: 'Số điện thoại không hợp lệ',
  })
  phone?: string;
}