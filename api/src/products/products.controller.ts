import { Controller, Get, Post, Put, Delete, Body, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { ProductQueryDto } from './dto/product-query.dto';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('products')
@Controller('products')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  /**
   * Tìm kiếm sản phẩm
   */
  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Tìm kiếm sản phẩm nhanh' })
  async searchProducts(
    @Query() query: ProductQueryDto,
    @GetCurrentUser('role') userRole: string,
  ) {
    return this.productsService.findAll(query, userRole);
  }

  /**
   * Lấy danh sách sản phẩm
   */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Lấy danh sách sản phẩm với bộ lọc và phân trang' })
  async getAllProducts(
    @Query() query: ProductQueryDto,
    @GetCurrentUser('role') userRole: string,
  ) {
    return this.productsService.findAll(query, userRole);
  }

  /**
   * Lấy sản phẩm nổi bật
   */
  @Public()
  @Get('featured')
  @ApiOperation({ summary: 'Lấy danh sách sản phẩm nổi bật' })
  async getFeaturedProducts(
    @Query('limit') limit: number = 10,
  ) {
    return this.productsService.findAll({ 
      isFeatured: true, 
      limit: Math.min(limit, 20),
      page: 1 
    });
  }

  /**
   * Lấy chi tiết sản phẩm theo Handle
   */
  @Get('admin/id/:id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Láº¥y chi tiáº¿t sáº£n pháº©m theo ID cho admin' })
  async getAdminProductById(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Public()
  @Get(':handle')
  @ApiOperation({ summary: 'Lấy chi tiết sản phẩm theo slug (handle)' })
  async getProductByHandle(@Param('handle') handle: string) {
    return this.productsService.findOneByHandle(handle);
  }

  /**
   * Lấy chi tiết sản phẩm theo ID
   */
  @Public()
  @Get('id/:id')
  @ApiOperation({ summary: 'Lấy chi tiết sản phẩm theo ID' })
  async getProductById(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  /**
   * Tạo sản phẩm mới
   */
  @Post()
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Tạo sản phẩm mới' })
  async createProduct(@Body() data: CreateProductDto) {
    return this.productsService.create(data);
  }

  /**
   * Cập nhật sản phẩm
   */
  @Put(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Cập nhật sản phẩm' })
  async updateProduct(@Param('id') id: string, @Body() data: UpdateProductDto) {
    return this.productsService.update(id, data);
  }

  /**
   * Lấy danh sách variant của sản phẩm
   */
  @Public()
  @Get(':id/variants')
  @ApiOperation({ summary: 'Lấy danh sách variant của sản phẩm' })
  async getVariants(@Param('id') id: string) {
    return this.productsService.getVariants(id);
  }

  /**
   * Cập nhật danh sách variant của sản phẩm
   */
  @Put(':id/variants')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Cập nhật danh sách variant của sản phẩm' })
  async updateVariants(
    @Param('id') id: string, 
    @Body() { variants }: { variants: any[] }
  ) {
    return this.productsService.updateVariants(id, variants);
  }

  /**
   * Xóa sản phẩm
   */
  @Delete(':id')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Xóa sản phẩm' })
  async deleteProduct(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
