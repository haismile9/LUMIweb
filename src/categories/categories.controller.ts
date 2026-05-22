import { Controller, Get, Post, Put, Delete, Body, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CategoryQueryDto } from './dto/category-query.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/create-category.dto';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('categories')
@Controller('categories')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  /**
   * Lấy danh sách danh mục
   */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Lấy danh sách danh mục (Cấu trúc cây hoặc phẳng)' })
  async getAllCategories(
    @Query() query: CategoryQueryDto,
    @GetCurrentUser('role') userRole: string,
  ) {
    return this.categoriesService.findAll(query, userRole);
  }

  @Get('id/:id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Láº¥y chi tiáº¿t danh má»¥c theo ID' })
  async getCategoryById(@Param('id') id: string) {
    return this.categoriesService.findById(id);
  }

  @Put('reorder')
  @Roles('ADMIN', 'STAFF')
  async reorder(@Body() body: { categories: Array<{ id: string; position: number }> }) {
    return this.categoriesService.reorder(body.categories || []);
  }

  /**
   * Lấy chi tiết danh mục theo Slug
   */
  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Lấy chi tiết danh mục theo slug' })
  async getCategoryBySlug(@Param('slug') slug: string) {
    return this.categoriesService.findBySlug(slug);
  }

  /**
   * Tạo danh mục mới
   */
  @Post()
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Tạo danh mục mới' })
  async createCategory(@Body() data: CreateCategoryDto) {
    return this.categoriesService.create(data);
  }

  /**
   * Cập nhật danh mục
   */
  @Put(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Cập nhật danh mục' })
  async updateCategory(@Param('id') id: string, @Body() data: UpdateCategoryDto) {
    return this.categoriesService.update(id, data);
  }

  /**
   * Xóa danh mục
   */
  @Delete(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Xóa danh mục' })
  async deleteCategory(@Param('id') id: string) {
    return this.categoriesService.remove(id);
  }
}
