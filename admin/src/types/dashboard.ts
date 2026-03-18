export interface DashboardStatsResponse {
  success: boolean;
  data: {
    overview: {
      totalProducts: number;
      totalOrders: number;
      totalCustomers: number;
      totalRevenue: number;
    };
    growth: {
      revenueGrowthPercent: number;
      period: string;
    };
    revenueByPeriod: Array<{
      date: string;
      revenue: number;
    }>;
    bestSellingProducts: Array<{
      productId: string;
      title: string;
      totalQuantity: number;
      totalRevenue: number;
      imageUrl: string | null;
    }>;
    recentOrders: Array<{
      id: string;
      orderNumber: string;
      email: string;
      total: number;
      status: string;
      paymentStatus: string;
      createdAt: string;
      productPreview: string;
    }>;
    ordersByStatus: {
      pending: number;
      confirmed: number;
      processing: number;
      shipped: number;
      delivered: number;
      cancelled: number;
    };
  };
}