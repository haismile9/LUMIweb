import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  Query, 
  Put
} from '@nestjs/common';
import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { PageQueryDto } from './dto/page-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';

@Controller('pages')
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  /**
   * Tạo trang tĩnh (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post()
  create(@Body() createDto: CreatePageDto) {
    return this.pagesService.create(createDto);
  }

  /**
   * Danh sách trang tĩnh (Admin)
   */
  @Public()
  @Get()
  findAll(@Query() query: PageQueryDto) {
    return this.pagesService.findAll(query);
  }

  /**
   * Chi tiết trang tĩnh qua Handle (Public)
   * Sử dụng endpoint `/pages/handle/:handle` để tránh conflict với `/:id`
   */
  @Public()
  @Get('handle/:handle')
  findOneByHandle(@Param('handle') handle: string) {
    return this.pagesService.findOneByHandle(handle);
  }

  /**
   * Chi tiết trang tĩnh qua ID (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get(':id')
  findOneById(@Param('id') id: string) {
    return this.pagesService.findOneById(id);
  }

  /**
   * Cập nhật trang tĩnh (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Put(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdatePageDto) {
    return this.pagesService.update(id, updateDto);
  }
  
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id')
  patch(@Param('id') id: string, @Body() updateDto: UpdatePageDto) {
    return this.pagesService.update(id, updateDto);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/publish')
  publish(@Param('id') id: string) {
    return this.pagesService.publish(id);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/unpublish')
  unpublish(@Param('id') id: string) {
    return this.pagesService.unpublish(id);
  }

  /**
   * Xóa trang tĩnh (Admin)
   */
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pagesService.remove(id);
  }
}
