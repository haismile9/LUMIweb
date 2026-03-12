import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Statistic,
  Spin,
  Typography,
  Table,
  Tag,
  Empty,
  Space,
  Button,
  Radio,
  Tooltip,
  Avatar,
  Popover,
} from 'antd';
import {
  ShoppingOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
  DollarOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  EyeOutlined,
  FileExcelOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { statsAPI } from '@/lib/api';

const { Title, Text } = Typography;

interface DashboardStatsResponse {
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

const COLORS = ['#1677ff', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#eb2f96'];

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Chờ xác nhận', color: 'orange' },
  CONFIRMED: { label: 'Đã xác nhận', color: 'blue' },
  PROCESSING: { label: 'Đang xử lý', color: 'processing' },
  SHIPPED: { label: 'Đã gửi', color: 'cyan' },
  DELIVERED: { label: 'Đã giao', color: 'green' },
  CANCELLED: { label: 'Đã hủy', color: 'red' },
};

export default function DashboardAnt() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');

  useEffect(() => {
    fetchStats();
  }, [period]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await statsAPI.getDashboard(period);
      setStats(data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num);
  };

  const getGrowthColor = () => {
    if (!stats) return '#666';
    return stats.growth.revenueGrowthPercent >= 0 ? '#52c41a' : '#f5222d';
  };

  const getGrowthIcon = () => {
    if (!stats) return null;
    return stats.growth.revenueGrowthPercent >= 0 ? (
      <ArrowUpOutlined />
    ) : (
      <ArrowDownOutlined />
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!stats) {
    return (
      <Empty
        description="Không thể tải dữ liệu dashboard"
        style={{ marginTop: 48 }}
      />
    );
  }

  const ordersStatusData = [
    { name: 'Chờ xác nhận', value: stats.ordersByStatus.pending },
    { name: 'Đã xác nhận', value: stats.ordersByStatus.confirmed },
    { name: 'Đang xử lý', value: stats.ordersByStatus.processing },
    { name: 'Đã gửi', value: stats.ordersByStatus.shipped },
    { name: 'Đã giao', value: stats.ordersByStatus.delivered },
    { name: 'Đã hủy', value: stats.ordersByStatus.cancelled },
  ].filter(item => item.value > 0);

  const recentOrdersColumns = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
      render: (text: string) => <a>{text}</a>,
      width: 120,
    },
    {
      title: 'Khách hàng',
      dataIndex: 'email',
      key: 'email',
      ellipsis: true,
      render: (text: string) => <Text ellipsis>{text}</Text>,
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'productPreview',
      key: 'productPreview',
      ellipsis: true,
      width: 200,
      render: (text: string) => (
        <Tooltip title={text}>
          <Text ellipsis>{text}</Text>
        </Tooltip>
      ),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'total',
      key: 'total',
      align: 'right' as const,
      render: (amount: number) => (
        <Text strong>{formatCurrency(amount)}</Text>
      ),
      width: 130,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusConfig = STATUS_MAP[status] || { label: status, color: 'default' };
        return <Tag color={statusConfig.color}>{statusConfig.label}</Tag>;
      },
      width: 110,
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 80,
      render: (_: any, record: any) => (
        <Button
          type="text"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/orders/${record.id}`)}
        />
      ),
    },
  ];

  const bestSellingColumns = [
    {
      title: 'Sản phẩm',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (text: string, record: any) => (
        <Space>
          <Avatar
            size="small"
            src={record.imageUrl}
            icon={<ShoppingOutlined />}
          />
          <Text ellipsis style={{ maxWidth: 150 }}>{text}</Text>
        </Space>
      ),
    },
    {
      title: 'Số lượng bán',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      align: 'center' as const,
      width: 100,
      render: (qty: number) => (
        <Text strong style={{ color: '#1677ff' }}>
          {formatNumber(qty)}
        </Text>
      ),
    },
    {
      title: 'Doanh thu',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      align: 'right' as const,
      width: 130,
      render: (revenue: number) => (
        <Text strong>{formatCurrency(revenue)}</Text>
      ),
    },
  ];

  return (
    <div style={{ padding: '32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={2} style={{ margin: 0, marginBottom: 8 }}>
            Dashboard
          </Title>
          <Text type="secondary">Tổng quan hệ thống & phân tích</Text>
        </div>
        <Space>
          <Popover
            content="Tính năng đang phát triển"
            title="Xuất báo cáo"
          >
            <Button
              type="default"
              icon={<FileExcelOutlined />}
              disabled
            >
              Xuất báo cáo
            </Button>
          </Popover>
        </Space>
      </div>

      {/* Period Selector */}
      <Card style={{ marginBottom: 24 }}>
        <Space>
          <CalendarOutlined />
          <span>Khoảng thời gian:</span>
          <Radio.Group
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <Radio.Button value="weekly">Hàng tuần (7 ngày)</Radio.Button>
            <Radio.Button value="monthly">Hàng tháng (30 ngày)</Radio.Button>
          </Radio.Group>
        </Space>
      </Card>

      {/* Overview Statistics */}
      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card
            hoverable
            onClick={() => navigate('/products')}
            style={{ cursor: 'pointer' }}
          >
            <Statistic
              title="Tổng sản phẩm"
              value={stats.overview.totalProducts}
              prefix={<ShoppingOutlined style={{ color: '#1677ff' }} />}
              styles={{ content: { color: '#1677ff' } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            hoverable
            onClick={() => navigate('/orders')}
            style={{ cursor: 'pointer' }}
          >
            <Statistic
              title="Đơn hàng"
              value={stats.overview.totalOrders}
              prefix={<ShoppingCartOutlined style={{ color: '#52c41a' }} />}
              styles={{ content: { color: '#52c41a' } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card
            hoverable
            onClick={() => navigate('/users')}
            style={{ cursor: 'pointer' }}
          >
            <Statistic
              title="Khách hàng"
              value={stats.overview.totalCustomers}
              prefix={<TeamOutlined style={{ color: '#722ed1' }} />}
              styles={{ content: { color: '#722ed1' } }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Doanh thu"
              value={formatCurrency(stats.overview.totalRevenue)}
              prefix={<DollarOutlined style={{ color: '#fa8c16' }} />}
              styles={{ content: { color: '#fa8c16' } }}
              suffix={
                <span
                  style={{
                    fontSize: 14,
                    color: getGrowthColor(),
                    marginLeft: 8,
                  }}
                >
                  {getGrowthIcon()} {Math.abs(stats.growth.revenueGrowthPercent)}%
                </span>
              }
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              So với {stats.growth.period}
            </Text>
          </Card>
        </Col>
      </Row>

      {/* Charts Section */}
      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        {/* Revenue Chart */}
        <Col xs={24} lg={16}>
          <Card title="Biểu đồ doanh thu">
            {stats.revenueByPeriod.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.revenueByPeriod}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => {
                      if (value >= 1000000) {
                        return `${(value / 1000000).toFixed(1)}M`;
                      } else if (value >= 1000) {
                        return `${(value / 1000).toFixed(0)}K`;
                      }
                      return value.toString();
                    }}
                    label={{ 
                      value: 'Doanh thu (đ)', 
                      angle: -90, 
                      position: 'insideLeft',
                      style: { fontSize: 12, fill: '#666' }
                    }}
                  />
                  <RechartsTooltip
                    formatter={(value: number | undefined) => formatCurrency(value || 0)}
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #f0f0f0',
                      borderRadius: 4,
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="revenue"
                    fill="#1677ff"
                    name="Doanh thu"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Không có dữ liệu" style={{ marginTop: 24 }} />
            )}
          </Card>
        </Col>

        {/* Orders Status Distribution */}
        <Col xs={24} lg={8}>
          <Card title="Phân bố trạng thái đơn hàng">
            {ordersStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={ordersStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#1677ff"
                    dataKey="value"
                  >
                    {ordersStatusData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Không có dữ liệu" style={{ marginTop: 24 }} />
            )}
          </Card>
        </Col>
      </Row>

      {/* Best Selling Products */}
      <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
        <Col xs={24}>
          <Card
            title="Sản phẩm bán chạy"
            extra={
              <a onClick={() => navigate('/products')}>
                Xem tất cả
              </a>
            }
          >
            {stats.bestSellingProducts.length > 0 ? (
              <Table
                dataSource={stats.bestSellingProducts}
                columns={bestSellingColumns}
                pagination={{ pageSize: 5, hideOnSinglePage: true }}
                rowKey="productId"
                size="small"
              />
            ) : (
              <Empty description="Không có dữ liệu" />
            )}
          </Card>
        </Col>
      </Row>

      {/* Recent Orders */}
      <Row gutter={[24, 24]}>
        <Col xs={24}>
          <Card
            title="Đơn hàng gần đây"
            extra={
              <a onClick={() => navigate('/orders')}>
                Xem tất cả
              </a>
            }
          >
            {stats.recentOrders.length > 0 ? (
              <Table
                dataSource={stats.recentOrders}
                columns={recentOrdersColumns}
                pagination={{ pageSize: 10, hideOnSinglePage: true }}
                rowKey="id"
                size="small"
              />
            ) : (
              <Empty description="Không có đơn hàng nào" />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
