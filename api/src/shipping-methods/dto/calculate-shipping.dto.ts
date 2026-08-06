import { IsString, IsNumber, IsOptional, Min, Length } from 'class-validator';
import { Type } from 'class-transformer';

export class CalculateShippingDto {
  @IsOptional()
  @IsString()
  shippingMethodCode?: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  subtotal: number;

  /**
   * Mã tỉnh/thành phố VN — dùng để lookup ShippingZone.
   * Nếu được cung cấp, Zone-based pricing được ưu tiên.
   */
  @IsOptional()
  @IsString()
  @Length(1, 20)
  provinceCode?: string;
}
