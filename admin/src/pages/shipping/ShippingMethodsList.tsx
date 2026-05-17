import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Card,
  Button,
  Tag,
  Space,
  Typography,
  Row,
  Col,
  Spin,
  Empty,
  Statistic,
  message,
  Descriptions,
  Popconfirm,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  TruckOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  GiftOutlined,
} from '@ant-design/icons';
import { shippingMethodsAPI } from '@/lib/api';

const { Title, Text } = Typography;

interface ShippingMethod {
  id: string;
  code: string;
  name: string;
  description?: string;
  price: string;
  freeShippingThreshold?: string;
  estimatedDays?: number;
  estimatedDaysMax?: number;
  isActive: boolean;
  createdAt: string;
}

export default function ShippingMethodsListAnt() {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const data = await shippingMethodsAPI.getAll();
      setMethods(data);
    } catch (error: any) {
      console.error('Error fetching shipping methods:', error);
      message.error(error.message || 'Không thể tải danh sách phương thức vận chuyển');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await shippingMethodsAPI.delete(id);
      message.success('Đã xóa phương thức vận chuyển');
      fetchMethods();
    } catch (error: any) {
      console.error('Error deleting shipping method:', error);
      message.error(error.message || 'Không thể xóa phương thức vận chuyển');
    }
  };

  const formatPrice = (amount: string | number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  const activeCount = methods.filter(m => m.isActive).length;
  const inactiveCount = methods.filter(m => !m.isActive).length;

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={3} style={{ margin: 0, marginBottom: 4 }}>
            Phương thức vận chuyển
          </Title>
          <Text type="secondary">Quản lý các phương thức giao hàng</Text>
        </div>
        <Link to="/shipping/new">
          <Button type="primary" icon={<PlusOutlined />}>
            Thêm phương thức
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng phương thức"
              value={methods.length}
              prefix={<TruckOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đang hoạt động"
              value={activeCount}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đã tắt"
              value={inactiveCount}
              prefix={<CloseCircleOutlined style={{ color: '#999' }} />}
              valueStyle={{ color: '#999' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Shipping Methods List */}
      <Card title="Danh sách phương thức vận chuyển">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <Spin size="large" />
          </div>
        ) : methods.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa có phương thức vận chuyển nào"
            style={{ padding: '40px 0' }}
          >
            <Link to="/shipping/new">
              <Button type="primary" icon={<PlusOutlined />}>
                Thêm phương thức đầu tiên
              </Button>
            </Link>
          </Empty>
        ) : (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {methods.map((method) => (
              <Card
                key={method.id}
                type="inner"
                style={{
                  backgroundColor: method.isActive ? '#fff' : '#fafafa',
                  opacity: method.isActive ? 1 : 0.75,
                }}
              >
                <Row gutter={16} align="middle">
                  <Col flex="auto">
                    <Space direction="vertical" size="small" style={{ width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 8,
                            backgroundColor: method.isActive ? '#e6f4ff' : '#f0f0f0',
                          }}
                        >
                          <TruckOutlined
                            style={{
                              fontSize: 24,
                              color: method.isActive ? '#1677ff' : '#999',
                            }}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                            <Title level={5} style={{ margin: 0 }}>
                              {method.name}
                            </Title>
                            <Tag color={method.isActive ? 'success' : 'default'}>
                              {method.isActive ? 'Hoạt động' : 'Đã tắt'}
                            </Tag>
                          </div>
                          <Text type="secondary" style={{ fontFamily: 'monospace', fontSize: 12 }}>
                            {method.code}
                          </Text>
                          {method.description && (
                            <div style={{ marginTop: 4 }}>
                              <Text type="secondary" style={{ fontSize: 13 }}>
                                {method.description}
                              </Text>
                            </div>
                          )}
                        </div>
                      </div>

                      <Descriptions size="small" column={{ xs: 1, sm: 2, md: 4 }}>
                        <Descriptions.Item
                          label={
                            <Space>
                              <DollarOutlined style={{ color: '#52c41a' }} />
                              <span>Phí vận chuyển</span>
                            </Space>
                          }
                        >
                          <Text strong style={{ color: '#52c41a' }}>
                            {formatPrice(method.price)}
                          </Text>
                        </Descriptions.Item>

                        {method.estimatedDays && (
                          <Descriptions.Item
                            label={
                              <Space>
                                <ClockCircleOutlined />
                                <span>Thời gian giao</span>
                              </Space>
                            }
                          >
                            {method.estimatedDaysMax
                              ? `${method.estimatedDays} - ${method.estimatedDaysMax} ngày`
                              : `${method.estimatedDays} ngày`}
                          </Descriptions.Item>
                        )}

                        {method.freeShippingThreshold && (
                          <Descriptions.Item
                            label={
                              <Space>
                                <GiftOutlined style={{ color: '#ff4d4f' }} />
                                <span>Free ship từ</span>
                              </Space>
                            }
                          >
                            <Text strong style={{ color: '#ff4d4f' }}>
                              {formatPrice(method.freeShippingThreshold)}
                            </Text>
                          </Descriptions.Item>
                        )}
                      </Descriptions>
                    </Space>
                  </Col>
                  <Col>
                    <Space>
                      <Link to={`/shipping/${method.id}/edit`}>
                        <Button icon={<EditOutlined />} />
                      </Link>
                      <Popconfirm
                        title="Xác nhận xóa"
                        description={`Bạn có chắc muốn xóa phương thức "${method.name}"?`}
                        onConfirm={() => handleDelete(method.id)}
                        okText="Xóa"
                        cancelText="Hủy"
                        okButtonProps={{ danger: true }}
                      >
                        <Button
                          danger
                          icon={<DeleteOutlined />}
                        />
                      </Popconfirm>
                    </Space>
                  </Col>
                </Row>
              </Card>
            ))}
          </Space>
        )}
      </Card>
    </div>
  );
}
