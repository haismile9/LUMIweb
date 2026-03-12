import prisma from '../config/db.js';
import { startOfDay, endOfDay, subDays } from 'date-fns';

/**
 * GET /api/stats/dashboard
 * Comprehensive dashboard statistics with overview, revenue trends, best-selling products, and recent orders
 * Query params: ?period=weekly|monthly (default: weekly = 7 days)
 */
export const getDashboardStats = async (req, res) => {
  try {
    const period = req.query.period || 'weekly';
    const daysBack = period === 'monthly' ? 30 : 7;
    const startDate = subDays(new Date(), daysBack);

    // 1. Overview statistics
    const [totalProducts, totalOrders, totalCustomers, totalRevenueResult] = await Promise.all([
      prisma.product.count({
        where: {
          status: 'ACTIVE'
        }
      }),
      prisma.order.count(),
      prisma.user.count({
        where: {
          role: 'CUSTOMER'
        }
      }),
      prisma.order.aggregate({
        where: {
          status: 'DELIVERED',
          paymentStatus: 'PAID'
        },
        _sum: {
          total: true
        }
      })
    ]);

    const totalRevenue = totalRevenueResult._sum.total || 0;

    // 2. Revenue by period (daily breakdown)
    const revenueByDay = await prisma.order.findMany({
      where: {
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        createdAt: {
          gte: startDate
        }
      },
      select: {
        createdAt: true,
        total: true
      }
    });

    // Format and group by date
    const revenueMap = new Map();
    revenueByDay.forEach(item => {
      const dateKey = new Date(item.createdAt).toLocaleDateString('vi-VN');
      const existing = revenueMap.get(dateKey) || 0;
      revenueMap.set(dateKey, existing + (parseFloat(item.total) || 0));
    });

    const formattedRevenueByPeriod = Array.from(revenueMap.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // 3. Best-selling products
    const bestSellingByQuantity = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          status: 'DELIVERED',
          paymentStatus: 'PAID'
        }
      },
      _sum: {
        quantity: true,
        total: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: 10
    });

    // Fetch product details for best-selling products
    const bestSellingProducts = await Promise.all(
      bestSellingByQuantity.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: {
            id: true,
            title: true,
            images: {
              select: { url: true },
              take: 1
            }
          }
        });

        return {
          productId: item.productId,
          title: product?.title || 'Unknown',
          totalQuantity: item._sum.quantity || 0,
          totalRevenue: parseFloat(item._sum.total || 0),
          imageUrl: product?.images?.[0]?.url || null
        };
      })
    );

    // 4. Recent orders
    const recentOrders = await prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        email: true,
        total: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        items: {
          select: {
            quantity: true,
            product: {
              select: {
                title: true
              }
            }
          },
          take: 2 // Preview first 2 products
        }
      }
    });

    // 5. Growth calculation (compare with previous period)
    const previousStartDate = subDays(startDate, daysBack);
    const previousRevenue = await prisma.order.aggregate({
      where: {
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        createdAt: {
          gte: previousStartDate,
          lt: startDate
        }
      },
      _sum: {
        total: true
      }
    });

    const prevRevenueValue = previousRevenue._sum.total || 0;
    const revenueGrowth = prevRevenueValue > 0 
      ? ((totalRevenue - prevRevenueValue) / prevRevenueValue * 100).toFixed(2)
      : 0;

    // 6. Orders by status
    const ordersByStatus = await prisma.order.groupBy({
      by: ['status'],
      _count: true
    });

    const statusCounts = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0
    };

    ordersByStatus.forEach(item => {
      const key = item.status.toLowerCase();
      statusCounts[key] = item._count;
    });

    // 7. Format recent orders for display
    const formattedRecentOrders = recentOrders.map(order => ({
      id: order.id,
      orderNumber: order.orderNumber,
      email: order.email,
      total: parseFloat(order.total),
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      productPreview: order.items.map(item => `${item.product.title} (${item.quantity})`).join(', ')
    }));

    return res.json({
      success: true,
      data: {
        overview: {
          totalProducts,
          totalOrders,
          totalCustomers,
          totalRevenue: parseFloat(totalRevenue)
        },
        growth: {
          revenueGrowthPercent: parseFloat(revenueGrowth),
          period: period === 'monthly' ? '30 ngày' : '7 ngày'
        },
        revenueByPeriod: formattedRevenueByPeriod,
        bestSellingProducts,
        recentOrders: formattedRecentOrders,
        ordersByStatus: statusCounts
      },
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tải thống kê dashboard',
      error: error.message
    });
  }
};

/**
 * GET /api/stats/revenue
 * Detailed revenue statistics with customizable time range
 * Query params: ?startDate=2026-01-01&endDate=2026-02-07&groupBy=daily|weekly
 */
export const getRevenueStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'startDate and endDate are required'
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const revenueData = await prisma.order.findMany({
      where: {
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        createdAt: {
          gte: start,
          lte: end
        }
      },
      select: {
        createdAt: true,
        total: true
      }
    });

    // Group by date
    const revenueMap = new Map();
    revenueData.forEach(item => {
      const dateKey = new Date(item.createdAt).toLocaleDateString('vi-VN');
      const existing = revenueMap.get(dateKey) || { revenue: 0, orderCount: 0 };
      revenueMap.set(dateKey, {
        revenue: existing.revenue + parseFloat(item.total || 0),
        orderCount: existing.orderCount + 1
      });
    });

    const formattedData = Array.from(revenueMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orderCount: data.orderCount
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return res.json({
      success: true,
      data: formattedData,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error fetching revenue stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi tải thống kê doanh thu',
      error: error.message
    });
  }
};
