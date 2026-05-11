import { IsString, IsNumber, Min } from 'class-validator';

export class CalculateShippingDto {
  @IsString()
  shippingMethodCode: string;

  @IsNumber()
  @Min(0)
  subtotal: number;
}
