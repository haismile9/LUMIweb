import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GoogleAuthDto {
  @ApiProperty({
    example: 'eyJhbGciOiJSUzI1NiIs...',
    description: 'ID Token nhận được từ Google sau khi đăng nhập ở Frontend',
  })
  @IsString()
  @IsNotEmpty({ message: 'ID Token không được để trống' })
  idToken: string;

  @ApiPropertyOptional({
    description: 'ID của giỏ hàng session hiện tại để merge khi login',
  })
  @IsOptional()
  @IsString()
  sessionCartId?: string;
}
