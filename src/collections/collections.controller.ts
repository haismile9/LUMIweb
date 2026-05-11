import { Controller, Get, Post, Put, Delete, Body, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CollectionsService } from './collections.service';
import { CollectionQueryDto, CollectionProductsQueryDto } from './dto/collection-query.dto';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/create-collection.dto';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';


@ApiTags('collections')
@Public()
@Controller('collections')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class CollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  /**
   * GET /collections
   * Lấy tất cả bộ sưu tập với filter
   */
  @Get()
  async getAllCollections(@Query() query: CollectionQueryDto) {
    return this.collectionsService.getAllCollections(query);
  }

  /**
   * GET /collections/:handle
   * Lấy chi tiết một bộ sưu tập
   */
  @Get(':handle')
  async getCollectionByHandle(@Param('handle') handle: string) {
    return this.collectionsService.getCollectionByHandle(handle);
  }

  @Get(':handle/products')
  async getCollectionProducts(
    @Param('handle') handle: string,
    @Query() query: CollectionProductsQueryDto,
  ) {
    return this.collectionsService.getCollectionProducts(handle, query);
  }

  /**
   * Tạo bộ sưu tập mới
   */
  @Post()
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Tạo bộ sưu tập mới' })
  async createCollection(@Body() data: CreateCollectionDto) {
    return this.collectionsService.create(data);
  }

  /**
   * Cập nhật bộ sưu tập
   */
  @Put(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Cập nhật bộ sưu tập' })
  async updateCollection(@Param('id') id: string, @Body() data: UpdateCollectionDto) {
    return this.collectionsService.update(id, data);
  }

  /**
   * Xóa bộ sưu tập
   */
  @Delete(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Xóa bộ sưu tập' })
  async deleteCollection(@Param('id') id: string) {
    return this.collectionsService.remove(id);
  }
}
