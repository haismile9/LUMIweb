import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { AddressesService } from './addresses.service';

@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  findAll(@GetCurrentUser('id') userId: string) {
    return this.addressesService.findAll(userId);
  }

  @Get(':id')
  findOne(@GetCurrentUser('id') userId: string, @Param('id') id: string) {
    return this.addressesService.findOne(userId, id);
  }

  @Post()
  create(@GetCurrentUser('id') userId: string, @Body() dto: any) {
    return this.addressesService.create(userId, dto);
  }

  @Put(':id')
  update(@GetCurrentUser('id') userId: string, @Param('id') id: string, @Body() dto: any) {
    return this.addressesService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@GetCurrentUser('id') userId: string, @Param('id') id: string) {
    return this.addressesService.remove(userId, id);
  }

  @Patch(':id/default')
  setDefault(@GetCurrentUser('id') userId: string, @Param('id') id: string) {
    return this.addressesService.setDefault(userId, id);
  }
}
