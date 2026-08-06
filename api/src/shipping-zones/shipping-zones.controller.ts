import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ShippingZonesService } from './shipping-zones.service';
import { CreateShippingZoneDto } from './dto/create-shipping-zone.dto';
import { UpdateShippingZoneDto } from './dto/update-shipping-zone.dto';
import { AssignLocationDto } from './dto/assign-location.dto';
import { CreateShippingZoneRateDto } from './dto/create-shipping-zone-rate.dto';
import { UpdateShippingZoneRateDto } from './dto/update-shipping-zone-rate.dto';

@Controller('shipping-zones')
@Roles(UserRole.ADMIN)
export class ShippingZonesController {
  constructor(private readonly shippingZonesService: ShippingZonesService) {}

  // ============================================
  // ZONE CRUD
  // ============================================

  @Get()
  findAll() {
    return this.shippingZonesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.shippingZonesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateShippingZoneDto) {
    return this.shippingZonesService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateShippingZoneDto,
  ) {
    return this.shippingZonesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.shippingZonesService.remove(id);
  }

  // ============================================
  // LOCATION MANAGEMENT
  // ============================================

  /**
   * POST /shipping-zones/:id/locations
   * Gán tỉnh/thành vào zone
   */
  @Post(':id/locations')
  assignLocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignLocationDto,
  ) {
    return this.shippingZonesService.assignLocation(id, dto);
  }

  /**
   * POST /shipping-zones/:id/locations/bulk
   * Gán nhiều tỉnh/thành vào zone trong 1 request
   */
  @Post(':id/locations/bulk')
  bulkAssignLocations(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { provinceCodes: string[] },
  ) {
    return this.shippingZonesService.bulkAssignLocations(id, body.provinceCodes);
  }

  /**
   * DELETE /shipping-zones/:id/locations/:provinceCode
   * Bỏ tỉnh/thành khỏi zone
   */
  @Delete(':id/locations/:provinceCode')
  removeLocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('provinceCode') provinceCode: string,
  ) {
    return this.shippingZonesService.removeLocation(id, provinceCode);
  }

  // ============================================
  // RATE MANAGEMENT
  // ============================================

  /**
   * POST /shipping-zones/:id/rates
   * Thêm mức phí vào zone
   */
  @Post(':id/rates')
  createRate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateShippingZoneRateDto,
  ) {
    return this.shippingZonesService.createRate(id, dto);
  }

  /**
   * PATCH /shipping-zones/:id/rates/:rateId
   * Cập nhật mức phí
   */
  @Patch(':id/rates/:rateId')
  updateRate(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('rateId', ParseUUIDPipe) rateId: string,
    @Body() dto: UpdateShippingZoneRateDto,
  ) {
    return this.shippingZonesService.updateRate(id, rateId, dto);
  }

  /**
   * DELETE /shipping-zones/:id/rates/:rateId
   * Xóa mức phí
   */
  @Delete(':id/rates/:rateId')
  removeRate(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('rateId', ParseUUIDPipe) rateId: string,
  ) {
    return this.shippingZonesService.removeRate(id, rateId);
  }
}
