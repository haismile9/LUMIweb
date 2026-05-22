import { IsString, IsNumber, IsOptional, IsBoolean, Min, IsInt, Matches, MaxLength } from 'class-validator';

export class CreateShippingMethodDto {
  @IsString()
  name: string;

  @IsString()
  @Matches(/^[a-z0-9_-]+$/)
  @MaxLength(50)
  code: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  freeShippingThreshold?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  estimatedDays?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  estimatedDaysMax?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  description?: string;
}
