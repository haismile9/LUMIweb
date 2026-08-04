import { Body, Controller, Get, Post, UsePipes, ValidationPipe, Headers, UnauthorizedException } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { SePayWebhookDto } from './dto/sepay-webhook.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

@ApiTags('payments')
@Controller('payments')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get('methods')
  @ApiOperation({ summary: 'Lấy danh sách phương thức thanh toán' })
  getMethods() {
    return this.paymentsService.getMethods();
  }

  @Public()
  @Post('create')
  @ApiOperation({ summary: 'Tạo hoặc cập nhật phương thức thanh toán cho đơn hàng' })
  create(@Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(dto);
  }

  @Public()
  @Post('webhook/sepay')
  @ApiOperation({ summary: 'Webhook nhận thông báo thanh toán từ SePay' })
  async handleSePayWebhook(
    @Headers('authorization') authHeader: string,
    @Body() dto: SePayWebhookDto,
  ) {
    const expectedKey = this.configService.get<string>('SEPAY_WEBHOOK_API_KEY');
    // If SEPAY_WEBHOOK_API_KEY is configured, enforce authorization
    if (expectedKey) {
      if (!authHeader || authHeader !== `Apikey ${expectedKey}`) {
        throw new UnauthorizedException('Invalid API Key');
      }
    }
    return this.paymentsService.handleSePayWebhook(dto);
  }
}
