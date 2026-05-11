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
import { ShippingMethodsService } from './shipping-methods.service';
import { CreateShippingMethodDto } from './dto/create-shipping-method.dto';
import { UpdateShippingMethodDto } from './dto/update-shipping-method.dto';
import { CalculateShippingDto } from './dto/calculate-shipping.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';

@Controller('shipping-methods')
export class ShippingMethodsController {
  constructor(private readonly shippingMethodsService: ShippingMethodsService) {}

  /**
   * Tạo phương thức vận chuyển (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post()
  create(@Body() createDto: CreateShippingMethodDto) {
    return this.shippingMethodsService.create(createDto);
  }

  /**
   * Tính phí ship (Public)
   */
  @Public()
  @Post('calculate')
  calculate(@Body() calculateDto: CalculateShippingDto) {
    return this.shippingMethodsService.calculate(calculateDto);
  }

  /**
   * Danh sách phương thức vận chuyển
   */
  @Public() // Allow checkout page to fetch active shipping methods
  @Get()
  findAll(@Query('isActive') isActive?: string) {
    const isActiveBool = isActive === 'true' ? true : isActive === 'false' ? false : undefined;
    return this.shippingMethodsService.findAll(isActiveBool);
  }

  /**
   * Chi tiết phương thức (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.shippingMethodsService.findOne(id);
  }

  /**
   * Cập nhật phương thức (Admin)
   * Có thể dùng PUT thay vì PATCH do admin gửi lên cả form
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Put(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateShippingMethodDto) {
    return this.shippingMethodsService.update(id, updateDto);
  }

  /**
   * Xóa phương thức (Admin)
   */
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.shippingMethodsService.remove(id);
  }
}
