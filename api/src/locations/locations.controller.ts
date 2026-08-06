import { Controller, Get, Header, Param } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  /**
   * GET /locations/provinces
   * Danh sách 34 tỉnh/thành phố VN (từ 1/7/2025)
   * Public endpoint — không cần auth
   * Cache 24h vì data gần như không đổi
   */
  @Public()
  @Get('provinces')
  @Header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600')
  findAllProvinces() {
    return this.locationsService.findAllProvinces();
  }

  /**
   * GET /locations/provinces/:code/wards
   * Xã/phường theo tỉnh/thành
   * Public endpoint — không cần auth
   * Cache 24h
   */
  @Public()
  @Get('provinces/:code/wards')
  @Header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600')
  findWardsByProvince(@Param('code') code: string) {
    return this.locationsService.findWardsByProvince(code);
  }
}
