import { IsString, IsEnum, IsOptional } from 'class-validator';
import { PageStatus } from '@prisma/client';

export class CreatePageDto {
  @IsString()
  title: string;

  @IsString()
  handle: string;

  @IsString()
  body: string;

  @IsOptional()
  @IsString()
  bodySummary?: string;

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsEnum(PageStatus)
  status?: PageStatus;
}
