import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query, 
  UseGuards 
} from '@nestjs/common';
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
  ) {
    return this.ordersService.create(createOrderDto, userId, email);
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
}
