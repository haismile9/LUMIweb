import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  Table,
  Button,
  Tag,
  Input,
  Space,
  Typography,
  Spin,
  Empty,
  Statistic,
  Row,
  Col,
  Modal,
  message,
  Progress,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  TagOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { couponsAPI } from '@/lib/api';

const { Title, Text } = Typography;

interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: string;
  minOrderValue?: string;
  maxDiscountAmount?: string;
  usageLimit?: number;
  usageLimitPerUser?: number;
  usedCount: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
}

export default function CouponsListAnt() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const response = await couponsAPI.getAll({
        search: searchQuery || undefined,
      });
      setCoupons(response.data || []);
    } catch (error: any) {
      console.error('Error fetching coupons:', error);
      message.error(error.message || 'Không thể tải danh sách mã giảm giá');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCoupons();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleDelete = async (id: string, code: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: `Bạn có chắc muốn xóa mã giảm giá "${code}"?`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await couponsAPI.delete(id);
          message.success('Đã xóa mã giảm giá');
          fetchCoupons();
        } catch (error: any) {
          console.error('Error deleting coupon:', error);
          message.error(error.message || 'Không thể xóa mã giảm giá');
        }
      },
    });
  };

  const formatPrice = (amount: string | number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (!coupon.isActive)
      return { label: 'Tắt', color: 'default' };

    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      return { label: 'Chưa bắt đầu', color: 'blue' };
    }
    if (coupon.endDate && new Date(coupon.endDate) < now) {
      return { label: 'Hết hạn', color: 'red' };
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return { label: 'Hết lượt', color: 'red' };
    }

    return { label: 'Đang hoạt động', color: 'success' };
  };

  const activeCoupons = coupons.filter((c) => {
    const status = getCouponStatus(c);
    return status.label === 'Đang hoạt động';
  });

  const totalUsage = coupons.reduce((sum, c) => sum + c.usedCount, 0);

  const columns: ColumnsType<Coupon> = [
    {
      title: 'MÃ GIẢM GIÁ',
      dataIndex: 'code',
      key: 'code',
      width: 150,
      render: (code: string, record: Coupon) => (
        <div>
          <Tag color="blue" style={{ fontSize: 13, fontWeight: 600 }}>
            {code}
          </Tag>
          {record.description && (
            <div style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.description}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'GIẢM GIÁ',
      key: 'discount',
      width: 140,
      render: (_: any, record: Coupon) => (
        <div>
          <Text strong style={{ color: '#52c41a', fontSize: 15 }}>
            {record.discountType === 'PERCENTAGE'
              ? `${record.discountValue}%`
              : formatPrice(record.discountValue)}
          </Text>
          {record.maxDiscountAmount && record.discountType === 'PERCENTAGE' && (
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Tối đa {formatPrice(record.maxDiscountAmount)}
              </Text>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'ĐƠN TỐI THIỂU',
      dataIndex: 'minOrderValue',
      key: 'minOrderValue',
      width: 130,
      render: (value?: string) => (
        <Text>{value ? formatPrice(value) : '-'}</Text>
      ),
    },
    {
      title: 'SỬ DỤNG',
      key: 'usage',
      width: 150,
      render: (_: any, record: Coupon) => {
        const percent = record.usageLimit
          ? (record.usedCount / record.usageLimit) * 100
          : 0;
        return (
          <div>
            <div style={{ marginBottom: 4 }}>
              <Text>
                {record.usedCount}
                {record.usageLimit && ` / ${record.usageLimit}`}
              </Text>
            </div>
            {record.usageLimit && (
              <Progress
                percent={percent}
                size="small"
                showInfo={false}
                strokeColor={percent >= 100 ? '#ff4d4f' : '#1677ff'}
              />
            )}
          </div>
        );
      },
    },
    {
      title: 'THỜI GIAN',
      key: 'validity',
      width: 140,
      render: (_: any, record: Coupon) => (
        <div style={{ fontSize: 12 }}>
          <div>Từ: {formatDate(record.startDate)}</div>
          <div>Đến: {formatDate(record.endDate)}</div>
        </div>
      ),
    },
    {
      title: 'TRẠNG THÁI',
      key: 'status',
      width: 130,
      render: (_: any, record: Coupon) => {
        const status = getCouponStatus(record);
        return <Tag color={status.color}>{status.label}</Tag>;
      },
    },
    {
      title: 'HÀNH ĐỘNG',
      key: 'actions',
      width: 100,
      render: (_: any, record: Coupon) => (
        <Space>
          <Link to={`/coupons/${record.id}/edit`}>
            <Button type="text" icon={<EditOutlined />} size="small" />
          </Link>
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            size="small"
            onClick={() => handleDelete(record.id, record.code)}
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={3} style={{ margin: 0, marginBottom: 4 }}>
            Mã giảm giá
          </Title>
          <Text type="secondary">Quản lý các mã khuyến mãi và ưu đãi</Text>
        </div>
        <Link to="/coupons/new">
          <Button type="primary" icon={<PlusOutlined />}>
            Tạo mã giảm giá
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng mã giảm giá"
              value={coupons.length}
              prefix={<TagOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đang hoạt động"
              value={activeCoupons.length}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng lượt sử dụng"
              value={totalUsage}
              prefix={<DollarOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Search */}
      <div style={{ marginBottom: 16 }}>
        <Input
          placeholder="Tìm kiếm mã giảm giá..."
          prefix={<SearchOutlined />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ maxWidth: 400 }}
          allowClear
        />
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
          </div>
        ) : coupons.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              searchQuery
                ? 'Không tìm thấy mã giảm giá nào'
                : 'Chưa có mã giảm giá nào'
            }
            style={{ padding: '60px 0' }}
          >
            <Link to="/coupons/new">
              <Button type="primary" icon={<PlusOutlined />}>
                Tạo mã giảm giá đầu tiên
              </Button>
            </Link>
          </Empty>
        ) : (
          <Table
            columns={columns}
            dataSource={coupons}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showTotal: (total) => `Tổng ${total} mã giảm giá`,
            }}
          />
        )}
      </Card>
    </div>
  );
}
