import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GoogleAuthDto {
  @ApiProperty({
    example: 'eyJhbGciOiJSUzI1NiIs...',
    description: 'ID Token nhận được từ Google sau khi đăng nhập ở Frontend',
  })
  @IsString()
  @IsNotEmpty({ message: 'ID Token không được để trống' })
  idToken: string;
}
