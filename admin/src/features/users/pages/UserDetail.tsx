import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card,
  Button,
  Statistic,
  Row,
  Col,
  Tag,
  Spin,
  Space,
  Modal,
  Avatar,
  Timeline,
  Typography,
  theme,
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  ShoppingOutlined,
  StarOutlined,
  HomeOutlined,
  CalendarOutlined,
  PhoneOutlined,
  MailOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useUserDetailQuery, useDeleteUser } from '../hooks/useUsers';

const { Title, Text } = Typography;

interface UserDetail {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    orders: number;
    reviews: number;
    addresses: number;
  };
}

export default function UserDetailAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = theme.useToken();

  // TanStack Query to fetch user detail using custom hook
  const { data: user, isLoading: loading, error } = useUserDetailQuery(id) as {
    data: UserDetail | undefined;
    isLoading: boolean;
    error: any;
  };

  useEffect(() => {
    if (error) {
      console.error('Error fetching user:', error);
      Modal.error({
        title: 'Lỗi',
        content: error.message || 'Không thể tải thông tin người dùng',
        onOk: () => navigate('/users'),
      });
    }
  }, [error, navigate]);

  // Mutation for deleting user using custom hook
  const deleteMutation = useDeleteUser(() => {
    navigate('/users');
  });

  const handleDelete = () => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: `Bạn có chắc muốn xóa người dùng "${user?.name}"? Hành động này không thể hoàn tác.`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: () => deleteMutation.mutateAsync(id!),
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return (
      <Card>
        <Text>Không tìm thấy người dùng</Text>
      </Card>
    );
  }

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, string> = {
      ACTIVE: 'success',
      INACTIVE: 'error',
      PENDING: 'warning',
      SUSPENDED: 'error',
    };
    return statusMap[status] || 'default';
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: 'Đang hoạt động',
    INACTIVE: 'Không hoạt động',
    PENDING: 'Chờ xử lý',
    SUSPENDED: 'Bị khóa',
  };

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/users')}
          />
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Chi tiết người dùng
            </Title>
            <Text type="secondary">Xem và quản lý thông tin người dùng</Text>
          </div>
        </div>
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => navigate(`/users/${id}/edit`)}
          >
            Chỉnh sửa
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={handleDelete}
            loading={deleteMutation.isPending}
          >
            Xóa
          </Button>
        </Space>
      </div>

      <Row gutter={[24, 24]}>
        {/* Profile Section */}
        <Col xs={24} lg={8}>
          <Card
            style={{
              background: token.colorPrimary,
              color: 'white',
              borderRadius: 12,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <Avatar
                size={100}
                icon={<UserOutlined />}
                src={user.avatar}
                style={{
                  backgroundColor: '#fff',
                  color: token.colorPrimary,
                  margin: '0 auto 16px',
                  fontSize: 36,
                }}
              />
              <Title
                level={4}
                style={{
                  color: 'white',
                  margin: '0 0 8px 0',
                }}
              >
                {user.name}
              </Title>
              <div style={{ marginBottom: 16 }}>
                <Tag
                  color={getStatusColor(user.status)}
                  style={{ fontSize: 12 }}
                >
                  {statusLabels[user.status] || user.status}
                </Tag>
              </div>
              {!user.emailVerified && (
                <Tag color="warning" style={{ fontSize: 12 }}>
                  Chưa xác thực email
                </Tag>
              )}
            </div>
          </Card>

          {/* Contact Info */}
          <Card title="THÔNG TIN LIÊN HỆ" style={{ marginTop: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <MailOutlined /> EMAIL
                </Text>
                <Text>{user.email}</Text>
              </div>
              {user.phone && (
                <div>
                  <Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <PhoneOutlined /> SỐ ĐIỆN THOẠI
                  </Text>
                  <Text>{user.phone}</Text>
                </div>
              )}
              <div>
                <Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <CalendarOutlined /> NGÀY THAM GIA
                </Text>
                <Text>{dayjs(user.createdAt).format('DD/MM/YYYY HH:mm')}</Text>
              </div>
              {user.updatedAt && (
                <div>
                  <Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <LogoutOutlined /> CẬP NHẬT LẦN CUỐI
                  </Text>
                  <Text>{dayjs(user.updatedAt).format('DD/MM/YYYY HH:mm')}</Text>
                </div>
              )}
            </Space>
          </Card>

          {/* Additional Info */}
          <Card title="VAI TRÒ & QUYỀN" style={{ marginTop: 16 }}>
            <div>
              <Text type="secondary" style={{ marginBottom: 8, display: 'block' }}>
                VAI TRÒ
              </Text>
              <Tag color={user.role === 'ADMIN' ? 'red' : 'blue'}>
                {user.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'}
              </Tag>
            </div>
          </Card>
        </Col>

        {/* Content Section */}
        <Col xs={24} lg={16}>
          {/* Statistics */}
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Đơn hàng"
                  value={user._count?.orders || 0}
                  prefix={<ShoppingOutlined style={{ color: '#1677ff' }} />}
                  valueStyle={{ color: '#1677ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Đánh giá"
                  value={user._count?.reviews || 0}
                  prefix={<StarOutlined style={{ color: '#faad14' }} />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Địa chỉ"
                  value={user._count?.addresses || 0}
                  prefix={<HomeOutlined style={{ color: '#52c41a' }} />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
          </Row>

          {/* Activity History */}
          <Card title="LỊCH SỬ HOẠT ĐỘNG">
            <Timeline
              items={[
                {
                  dot: <LogoutOutlined style={{ color: '#1677ff', fontSize: 16 }} />,
                  children: (
                    <div>
                      <Text strong>Cập nhật tài khoản</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {dayjs(user.updatedAt).format('DD/MM/YYYY HH:mm')}
                      </Text>
                    </div>
                  ),
                },
                {
                  dot: <UserOutlined style={{ color: '#52c41a', fontSize: 16 }} />,
                  children: (
                    <div>
                      <Text strong>Tạo tài khoản</Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {dayjs(user.createdAt).format('DD/MM/YYYY HH:mm')}
                      </Text>
                    </div>
                  ),
                },
              ]}
            />
          </Card>

          {/* Additional Details */}
          <Card title="CHI TIẾT KHÁC" style={{ marginTop: 16 }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                  ID
                </Text>
                <Text code style={{ wordBreak: 'break-all' }}>
                  {user.id}
                </Text>
              </Col>
              <Col xs={24} sm={12}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
                  TRẠNG THÁI EMAIL
                </Text>
                <Tag color={user.emailVerified ? 'success' : 'warning'}>
                  {user.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'}
                </Tag>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
