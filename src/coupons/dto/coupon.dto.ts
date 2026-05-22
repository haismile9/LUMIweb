import { IsOptional, IsString, IsBoolean, IsInt, Min, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CouponQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}

export class ValidateCouponDto {
  @IsString()
  code: string;

  @IsOptional()
  @IsString()
  cartId?: string; // Optional: To check against specific cart items

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CouponCartItemDto)
  cartItems?: CouponCartItemDto[];

  @IsOptional()
  @Min(0)
  @Type(() => Number)
  subtotal?: number; // Optional: To calculate discount based on provided total
}

export class CouponCartItemDto {
  @IsString()
  productId: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity: number;
}
