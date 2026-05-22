import { IsString, IsEnum, IsOptional, Matches, MaxLength } from 'class-validator';
import { PageStatus } from '@prisma/client';

export class CreatePageDto {
  @IsString()
  title: string;

  @IsString()
  @Matches(/^[a-z0-9-]+$/)
  @MaxLength(120)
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
