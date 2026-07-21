import { Body, Controller, Get, Post } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Public()
  @Get('methods')
  getMethods() {
    return this.paymentsService.getMethods();
  }

  @Public()
  @Post('create')
  create(@Body() dto: any) {
    return this.paymentsService.create(dto);
  }
}
