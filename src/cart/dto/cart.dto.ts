import { IsOptional, IsString, IsUUID, IsNumber, Min, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty({ example: 'uuid-product-id' })
  @IsUUID()
  @IsNotEmpty()
  productId: string;

  @ApiProperty({ example: 'uuid-variant-id' })
  @IsUUID()
  @IsNotEmpty()
  variantId: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class UpdateCartItemDto {
  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(0)
  quantity: number;
}

export class MergeCartDto {
  @ApiProperty({ description: 'ID của giỏ hàng session (vô danh)' })
  @IsString()
  @IsNotEmpty()
  sessionCartId: string;

  @ApiProperty({ description: 'ID của giỏ hàng user (tùy chọn)', required: false })
  @IsOptional()
  @IsString()
  userCartId?: string;
}

export class CartQueryDto {
  @IsOptional()
  @IsString()
  sessionId?: string;

  @IsOptional()
  @IsString()
  cartId?: string;
}
