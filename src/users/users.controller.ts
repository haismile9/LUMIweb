import { 
  Controller, Get, Post, Body, Patch, Param, Delete, 
  Query, UseGuards, Req, ForbiddenException 
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UserQueryDto } from './dto/user-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { RolesGuard } from '../common/guards/roles.guard';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';

@ApiTags('users')
@Controller('users')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Lấy thông tin cá nhân (Profile)
   */
  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin profile của người dùng hiện tại' })
  getProfile(@GetCurrentUser('id') userId: string) {
    return this.usersService.findOne(userId);
  }

  /**
   * Cập nhật thông tin cá nhân
   */
  @Patch('me')
  @ApiOperation({ summary: 'Cập nhật thông tin profile của người dùng hiện tại' })
  updateProfile(
    @GetCurrentUser('id') userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    // Không cho phép user tự đổi role/status của mình qua endpoint này
    const { role, status, ...updateData } = dto;
    return this.usersService.update(userId, updateData);
  }

  /**
   * Danh sách người dùng (Admin/Staff)
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Lấy danh sách người dùng (Chỉ dành cho Admin/Staff)' })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  /**
   * Chi tiết người dùng (Admin/Staff)
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Lấy chi tiết người dùng theo ID (Chỉ dành cho Admin/Staff)' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  /**
   * Cập nhật người dùng (Admin)
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin người dùng bất kỳ (Chỉ dành cho Admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  /**
   * Xóa người dùng (Admin)
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Xóa người dùng (Chỉ dành cho Admin)' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
