import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Table,
  Input,
  Select,
  Tag,
  Button,
  Space,
  Typography,
  Avatar,
  Statistic,
  Row,
  Col,
  Modal,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  SearchOutlined,
  DeleteOutlined,
  UserOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { usersAPI } from '@/lib/api';

const { Title, Text } = Typography;
const { Option } = Select;

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
}

const roleOptions = [
  { value: 'all', label: 'Tất cả vai trò' },
  { value: 'ADMIN', label: 'Quản trị viên' },
  { value: 'CUSTOMER', label: 'Khách hàng' },
];

export default function UsersListAnt() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const navigate = useNavigate();
  const limit = 20;

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter, search]);

  const fetchUsers = async () => {
    setLoading(true);

    try {
      const data = await usersAPI.getAll({
        page,
        limit,
        ...(search && { search }),
        ...(roleFilter !== 'all' && { role: roleFilter }),
      });

      setUsers(data.data || []);
      setTotal(data.pagination?.total || 0);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      message.error(error.message || 'Lỗi khi tải người dùng');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: `Bạn có chắc muốn xóa người dùng "${userName}"?`,
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          await usersAPI.delete(userId);
          message.success('Xóa người dùng thành công!');
          fetchUsers();
        } catch (error: any) {
          console.error('Error deleting user:', error);
          message.error(error.message || 'Lỗi khi xóa người dùng');
        }
      },
    });
  };

  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const verifiedCount = users.filter((u) => u.emailVerified).length;

  const columns: ColumnsType<User> = [
    {
      title: 'NGƯỜI DÙNG',
      key: 'user',
      render: (_: any, record: User) => (
        <Space>
          <Avatar
            style={{ backgroundColor: '#1677ff' }}
            icon={<UserOutlined />}
          >
            {record.name.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <div>
              <Text strong>{record.name}</Text>
            </div>
            <div>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {record.email}
              </Text>
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: 'VAI TRÒ',
      dataIndex: 'role',
      key: 'role',
      width: 150,
      render: (role: string) => (
        <Tag color={role === 'ADMIN' ? 'red' : 'blue'}>
          {role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'}
        </Tag>
      ),
    },
    {
      title: 'XÁC THỰC EMAIL',
      dataIndex: 'emailVerified',
      key: 'emailVerified',
      width: 140,
      render: (verified: boolean) =>
        verified ? (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            Đã xác thực
          </Tag>
        ) : (
          <Tag color="warning">Chưa xác thực</Tag>
        ),
    },
    {
      title: 'NGÀY THAM GIA',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (date: string) => (
        <Text type="secondary">
          {new Date(date).toLocaleDateString('vi-VN')}
        </Text>
      ),
    },
    {
      title: 'HÀNH ĐỘNG',
      key: 'actions',
      width: 100,
      render: (_: any, record: User) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            title="Xem chi tiết"
            onClick={() => navigate(`/users/${record.id}`)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            title="Xóa"
            onClick={() => handleDeleteUser(record.id, record.name)}
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0, marginBottom: 4 }}>
          Quản lý Người dùng
        </Title>
        <Text type="secondary">Danh sách người dùng hệ thống</Text>
      </div>

      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Tổng người dùng"
              value={users.length}
              prefix={<TeamOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Quản trị viên"
              value={adminCount}
              prefix={<UserOutlined style={{ color: '#ff4d4f' }} />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Đã xác thực"
              value={verifiedCount}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginBottom: 16 }}>
        <Space size="middle" wrap>
          <Input
            placeholder="Tìm kiếm theo tên hoặc email..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 300 }}
            allowClear
          />
          <Select
            value={roleFilter}
            onChange={setRoleFilter}
            style={{ width: 200 }}
          >
            {roleOptions.map((option) => (
              <Option key={option.value} value={option.value}>
                {option.label}
              </Option>
            ))}
          </Select>
        </Space>
      </Card>

      {/* Table */}
      <Card>
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize: limit,
            total: total,
            onChange: (page) => setPage(page),
            showTotal: (total) => `Tổng ${total} người dùng`,
          }}
        />
      </Card>
    </div>
  );
}
