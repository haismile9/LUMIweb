import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query, 
  Req
} from '@nestjs/common';
import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Tạo đơn hàng mới (Checkout)
   */
  @Public()
  @Post()
  create(
    @Body() createOrderDto: CreateOrderDto,
    @GetCurrentUser('id') userId?: string,
    @GetCurrentUser('email') email?: string,
    @Req() req?: Request,
  ) {
    const sessionId = createOrderDto.sessionId || req?.cookies?.['session_cart_id'];
    console.log('OrdersController.create DEBUG:', { dtoSessionId: createOrderDto.sessionId, cookieSessionId: req?.cookies?.['session_cart_id'], userId });
    return this.ordersService.create(createOrderDto, userId, email, sessionId);
  }

  /**
   * Thống kê tổng quan (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get('stats/summary')
  getSummary() {
    return this.ordersService.getSummary();
  }

  /**
   * Lấy đơn hàng của chính tôi (Customer)
   */
  @Get('my')
  findMyOrders(
    @GetCurrentUser('id') userId: string,
    @Query() query: OrderQueryDto
  ) {
    return this.ordersService.findAll({ ...query, userId });
  }

  /**
   * Danh sách đơn hàng (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get()
  findAll(@Query() query: OrderQueryDto) {
    return this.ordersService.findAll(query);
  }

  /**
   * Theo dõi đơn hàng theo mã số (Public)
   */
  @Public()
  @Get('number/:orderNumber')
  trackOrderByNumber(
    @Param('orderNumber') orderNumber: string,
    @Query('email') email: string,
    @GetCurrentUser('id') userId?: string,
  ) {
    return this.ordersService.trackOrder(orderNumber, email, userId);
  }

  /**
   * Chi tiết đơn hàng
   */
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @GetCurrentUser('id') userId: string,
    @GetCurrentUser('role') role: UserRole
  ) {
    // Nếu là Admin/Staff thì cho xem mọi đơn, nếu là Customer chỉ cho xem đơn của họ
    const checkUserId = (role === UserRole.ADMIN || role === UserRole.STAFF) ? undefined : userId;
    return this.ordersService.findOne(id, checkUserId);
  }

  /**
   * Cập nhật trạng thái đơn hàng (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string, 
    @Body() updateOrderStatusDto: UpdateOrderStatusDto
  ) {
    return this.ordersService.updateStatus(id, updateOrderStatusDto);
  }

  @Public()
  @Post(':id/cancel')
  cancel(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @Body('cancelToken') cancelToken?: string,
    @GetCurrentUser('id') userId?: string,
    @GetCurrentUser('role') role?: UserRole,
  ) {
    return this.ordersService.cancel(id, userId, role, cancelToken, reason);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/payment-status')
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() body: { paymentStatus: any; transactionId?: string },
  ) {
    return this.ordersService.updatePaymentStatus(id, body.paymentStatus, body.transactionId);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/tracking')
  updateTracking(
    @Param('id') id: string,
    @Body() body: { trackingNumber?: string; trackingUrl?: string; trackingCompany?: string },
  ) {
    return this.ordersService.updateTracking(id, body);
  }
}
