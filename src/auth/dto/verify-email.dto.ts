import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

/**
 * POST /auth/verify-email
 * → Tìm User theo emailVerificationToken
 * → Set User.emailVerified = now()
 * → Xóa User.emailVerificationToken
 *
 * Schema: User.emailVerificationToken (String? @unique)
 */
export class VerifyEmailDto {
    @ApiProperty({
        example: 'x9k2m5p8q1r4...',
        description: 'Token xác thực email nhận được qua email',
    })
    @IsString()
    token: string;
}

/**
 * POST /auth/resend-verify-email
 * → Tạo lại User.emailVerificationToken mới
 * → Gửi lại email xác thực
 * Dùng khi: email verify hết hạn hoặc không nhận được
 */
export class ResendVerifyEmailDto {
    @ApiProperty({
        example: 'nguyenvana@gmail.com',
        description: 'Email cần gửi lại link xác thực',
    })
    @IsEmail({}, { message: 'Email không hợp lệ' })
    @Transform(({ value }) => value?.toLowerCase().trim())
    email: string;
}