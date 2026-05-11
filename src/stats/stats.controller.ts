import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('dashboard')
  @Roles('ADMIN', 'STAFF')
  @ApiOperation({ summary: 'Lấy dữ liệu thống kê cho Dashboard' })
  async getDashboardStats(@Query('period') period: string = 'weekly') {
    // Tạm thời trả về dữ liệu mẫu để Admin Panel có thể hiển thị
    // Sau này có thể tính toán thực tế từ bảng Order và Product
    const [userCount, productCount, orderCount, categoryCount] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.product.count(),
      this.prisma.order.count(),
      this.prisma.category.count(),
    ]);

    return {
      totals: {
        users: userCount,
        products: productCount,
        orders: orderCount,
        categories: categoryCount,
        revenue: 150000000, // Ví dụ: 150tr VNĐ
      },
      charts: {
        sales: [
          { date: '2024-05-01', amount: 1200000 },
          { date: '2024-05-02', amount: 1500000 },
          { date: '2024-05-03', amount: 900000 },
          { date: '2024-05-04', amount: 2100000 },
          { date: '2024-05-05', amount: 1800000 },
          { date: '2024-05-06', amount: 2500000 },
          { date: '2024-05-07', amount: 1400000 },
        ],
      },
    };
  }
}
