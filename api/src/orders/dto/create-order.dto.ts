import { IsString, IsOptional, IsEmail, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAddressDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  address1: string;

  @IsString()
  @IsOptional()
  address2?: string;

  @IsString()
  city: string;

  @IsString()
  @IsOptional()
  province?: string;

  @IsString()
  @IsOptional()
  zip?: string;
}

export class CreateOrderDto {
  @IsUUID()
  cartId: string;

  @IsUUID()
  @IsOptional()
  shippingAddressId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateAddressDto)
  newShippingAddress?: CreateAddressDto;

  @IsString()
  paymentMethod: string;

  @IsString()
  @IsOptional()
  customerNote?: string;

  @IsString()
  @IsOptional()
  couponCode?: string;

  @IsString()
  @IsOptional()
  shippingMethodCode?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  sessionId?: string;
}
