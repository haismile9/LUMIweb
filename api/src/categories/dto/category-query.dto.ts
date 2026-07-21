import { IsOptional, IsBoolean, IsString, IsNumber } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryQueryDto {
  @ApiPropertyOptional({ description: 'Bao gồm cả các danh mục bị ẩn (Admin only)' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  includeHidden?: boolean;

  @ApiPropertyOptional({ description: 'ID của danh mục cha để lọc' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ description: 'Cấp độ của danh mục' })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  level?: number;

  @ApiPropertyOptional({ description: 'Trả về danh sách phẳng thay vì cấu trúc cây' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  flat?: boolean;
}
