import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Table,
  Input,
  Tag,
  Tabs,
  Button,
  Statistic,
  Row,
  Col,
  Space,
  Typography,
  Spin,
  Empty,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  SearchOutlined,
  EyeOutlined,
  ShoppingOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { ordersAPI } from '@/lib/api';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  total: string;
  user: { name: string; email: string } | null;
  createdAt: string;
}

interface OrderStats {
  total: number;
  pending: number;
  completed: number;
  revenue: string;
}

const statusTabs = [
  { key: 'all', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'PROCESSING', label: 'Đang xử lý' },
  { key: 'SHIPPED', label: 'Đang giao' },
  { key: 'DELIVERED', label: 'Hoàn thành' },
];

const statusColors: { [key: string]: string } = {
  PENDING: 'orange',
  CONFIRMED: 'blue',
  PROCESSING: 'cyan',
  SHIPPED: 'purple',
  DELIVERED: 'green',
  CANCELLED: 'red',
};

const statusText: { [key: string]: string } = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang xử lý',
  SHIPPED: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

export default function OrdersListAnt() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [page, activeTab, search]);

  const fetchOrders = async () => {
    setLoading(true);

    try {
      const data = await ordersAPI.getAll({
        page,
        limit,
        ...(search && { search }),
        ...(activeTab !== 'all' && { status: activeTab }),
      });

      setOrders(data.data || []);
      setTotal(data.pagination?.total || 0);
    } catch (error: any) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await ordersAPI.getStats();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const formatPrice = (amount: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  const columns: ColumnsType<Order> = [
    {
      title: 'MÃ ĐƠN',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
      width: 140,
      render: (orderNumber: string, record: Order) => (
        <Button
          type="link"
          onClick={() => navigate(`/orders/${record.id}`)}
          style={{ padding: 0, fontWeight: 600 }}
        >
          #{orderNumber}
        </Button>
      ),
    },
    {
      title: 'KHÁCH HÀNG',
      key: 'customer',
      render: (_: any, record: Order) => (
        <Text strong>{record.user?.name || 'Khách vãng lai'}</Text>
      ),
    },
    {
      title: 'NGÀY ĐẶT',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date: string) => (
        <Text type="secondary">
          {new Date(date).toLocaleDateString('vi-VN')}
        </Text>
      ),
    },
    {
      title: 'TỔNG TIỀN',
      dataIndex: 'total',
      key: 'total',
      width: 140,
      render: (total: string) => <Text strong>{formatPrice(total)}</Text>,
    },
    {
      title: 'THANH TOÁN',
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
      width: 140,
      render: (method: string) => (
        <Text>{method === 'COD' || method === 'cod' ? 'COD' : 'Chuyển khoản'}</Text>
      ),
    },
    {
      title: 'TRẠNG THÁI',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>
          {statusText[status] || status}
        </Tag>
      ),
    },
    {
      title: '',
      key: 'action',
      width: 80,
      render: (_: any, record: Order) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/orders/${record.id}`)}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, marginBottom: 4 }}>
          Quản lý Đơn hàng
        </Title>
        <Text type="secondary">Hệ thống quản lý</Text>
      </div>

      {/* Stats Cards */}
      {stats && (
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Tổng đơn hàng"
                value={stats.total}
                prefix={<ShoppingOutlined style={{ color: '#666' }} />}
                suffix={
                  <Space style={{ fontSize: 12, color: '#52c41a' }}>
                    <RiseOutlined />
                    <span>+12%</span>
                  </Space>
                }
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Đang xử lý"
                value={stats.pending}
                prefix={<ClockCircleOutlined style={{ color: '#fa8c16' }} />}
                suffix={
                  <Tag color="orange" style={{ marginLeft: 8 }}>
                    Chờ duyệt
                  </Tag>
                }
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Đã hoàn thành"
                value={stats.completed}
                prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                suffix={
                  <Space style={{ fontSize: 12, color: '#52c41a' }}>
                    <CheckCircleOutlined />
                    <span>90%</span>
                  </Space>
                }
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="Doanh thu"
                value={formatPrice(stats.revenue)}
                prefix={<RiseOutlined style={{ color: '#1677ff' }} />}
                suffix={
                  <Space style={{ fontSize: 12, color: '#52c41a' }}>
                    <RiseOutlined />
                    <span>+16%</span>
                  </Space>
                }
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Search */}
      <div style={{ marginBottom: 24 }}>
        <Input
          placeholder="Tìm kiếm đơn hàng, khách hàng..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 400 }}
          allowClear
        />
      </div>

      {/* Tabs & Table */}
      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            setPage(1);
          }}
        >
          {statusTabs.map((tab) => (
            <TabPane tab={tab.label} key={tab.key}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                  <Spin size="large" />
                  <div style={{ marginTop: 16 }}>
                    <Text type="secondary">Đang tải...</Text>
                  </div>
                </div>
              ) : orders.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    search || activeTab !== 'all'
                      ? 'Không tìm thấy đơn hàng nào. Thử thay đổi bộ lọc.'
                      : 'Chưa có đơn hàng nào'
                  }
                  style={{ padding: '60px 0' }}
                />
              ) : (
                <Table
                  columns={columns}
                  dataSource={orders}
                  rowKey="id"
                  loading={loading}
                  pagination={{
                    current: page,
                    pageSize: limit,
                    total: total,
                    onChange: (page) => setPage(page),
                    showSizeChanger: false,
                    showTotal: (total) => `Tổng ${total} đơn hàng`,
                  }}
                />
              )}
            </TabPane>
          ))}
        </Tabs>
      </Card>
    </div>
  );
}
