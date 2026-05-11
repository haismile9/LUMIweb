import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  Query 
} from '@nestjs/common';
import { CouponsService } from './coupons.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { CouponQueryDto, ValidateCouponDto } from './dto/coupon.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';

@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  /**
   * Tạo mã giảm giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post()
  create(@Body() createCouponDto: CreateCouponDto) {
    return this.couponsService.create(createCouponDto);
  }

  /**
   * Danh sách mã giảm giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get()
  findAll(@Query() query: CouponQueryDto) {
    return this.couponsService.findAll(query);
  }

  /**
   * Chi tiết mã giảm giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.couponsService.findOne(id);
  }

  /**
   * Cập nhật mã giảm giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCouponDto: UpdateCouponDto) {
    return this.couponsService.update(id, updateCouponDto);
  }

  /**
   * Xóa mã giảm giá (Admin)
   */
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.couponsService.remove(id);
  }

  /**
   * Kiểm tra mã giảm giá (Public)
   */
  @Public()
  @Post('validate')
  validate(
    @Body() validateDto: ValidateCouponDto,
    @GetCurrentUser('id') userId?: string,
    @GetCurrentUser('email') email?: string,
  ) {
    return this.couponsService.validate(validateDto, userId, email);
  }
}
