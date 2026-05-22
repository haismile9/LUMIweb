import { IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class ShippingMethodQueryDto {
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}
