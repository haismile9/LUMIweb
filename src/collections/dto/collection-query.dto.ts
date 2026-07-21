import { IsOptional, IsBoolean, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum CollectionSortType {
  COLLECTION_DEFAULT = 'COLLECTION_DEFAULT',
  PRICE_ASC         = 'PRICE_ASC',
  PRICE_DESC        = 'PRICE_DESC',
  TITLE_ASC         = 'TITLE_ASC',
  CREATED           = 'CREATED',
}

export class CollectionQueryDto {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => (value === undefined ? undefined : value === 'true' || value === true))
  isFeatured?: boolean;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => (value === undefined ? true : value === 'true' || value === true))
  isVisible?: boolean = true;
}

export class CollectionProductsQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: CollectionSortType, default: CollectionSortType.COLLECTION_DEFAULT })
  @IsOptional()
  @IsEnum(CollectionSortType, {
    message: `sort phải là một trong: ${Object.values(CollectionSortType).join(', ')}`,
  })
  sort?: CollectionSortType = CollectionSortType.COLLECTION_DEFAULT;
}
