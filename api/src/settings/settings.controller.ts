import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { SettingsService } from './settings.service';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Public()
  @Get()
  findAll() {
    return this.settingsService.findAll();
  }

  @Public()
  @Get(':key')
  findByKey(@Param('key') key: string) {
    return this.settingsService.findByKey(key);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post()
  create(@Body() dto: any) {
    return this.settingsService.upsert(dto.key, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Put('bulk')
  bulkUpdate(@Body() dto: any) {
    return this.settingsService.bulkUpdate(dto);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Put(':key')
  update(@Param('key') key: string, @Body() dto: any) {
    return this.settingsService.upsert(key, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Delete(':key')
  remove(@Param('key') key: string) {
    return this.settingsService.remove(key);
  }
}
