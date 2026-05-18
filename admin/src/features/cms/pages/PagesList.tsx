import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Typography,
  Tag,
  Modal,
  Empty,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { usePagesQuery, useDeletePageMutation } from '../hooks/usePages';

const { Title } = Typography;

interface Page {
  id: string;
  title: string;
  handle: string;
  bodySummary: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function PagesList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch pages
  const { data, isLoading: loading, error } = usePagesQuery({
    page: currentPage,
    limit: 20,
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
  });
  const deleteMutation = useDeletePageMutation();

  const pages: Page[] = data?.data || [];
  const total = data?.pagination?.total || 0;

  useEffect(() => {
    if (error) {
      console.error('Error fetching pages:', error);
    }
  }, [error]);

  const handleDelete = (id: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa trang này?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: () => {
        deleteMutation.mutate(id);
      },
    });
  };

  const columns: ColumnsType<Page> = [
    {
      title: 'Tiêu đề',
      dataIndex: 'title',
      key: 'title',
      render: (title) => <span style={{ fontWeight: 500 }}>{title}</span>,
    },
    {
      title: 'Handle',
      dataIndex: 'handle',
      key: 'handle',
      render: (handle) => <Tag style={{ fontFamily: 'monospace' }}>{handle}</Tag>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => {
        const config: Record<string, { color: string; text: string }> = {
          PUBLISHED: { color: 'success', text: 'Công khai' },
          DRAFT: { color: 'default', text: 'Nháp' },
          ARCHIVED: { color: 'warning', text: 'Lưu trữ' },
        };
        const { color, text } = config[status] || config.DRAFT;
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Link to={`/cms/${record.id}/edit`}>
            <Button type="text" icon={<EditOutlined />} />
          </Link>
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
            loading={deleteMutation.isPending && deleteMutation.variables === record.id}
          />
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Trang CMS
          </Title>
          <span style={{ color: '#666' }}>Quản lý các trang nội dung tĩnh</span>
        </div>
        <Link to="/cms/new">
          <Button type="primary" icon={<PlusOutlined />}>
            Tạo trang mới
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Space style={{ marginBottom: 16, width: '100%' }} size="middle">
        <Input
          placeholder="Tìm kiếm trang..."
          prefix={<SearchOutlined />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: 300 }}
        />
        <Select
          placeholder="Tất cả trạng thái"
          value={statusFilter || undefined}
          onChange={(val) => {
            setStatusFilter(val);
            setCurrentPage(1); // Reset page on filter change
          }}
          style={{ width: 200 }}
          allowClear
        >
          <Select.Option value="PUBLISHED">Công khai</Select.Option>
          <Select.Option value="DRAFT">Nháp</Select.Option>
          <Select.Option value="ARCHIVED">Lưu trữ</Select.Option>
        </Select>
      </Space>

      {/* Table */}
      <Table
        columns={columns}
        dataSource={pages}
        rowKey="id"
        loading={loading}
        locale={{
          emptyText: (
            <Empty
              image={<FileTextOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />}
              description="Chưa có trang nào"
            />
          ),
        }}
        pagination={{
          current: currentPage,
          pageSize: 20,
          total: total,
          onChange: setCurrentPage,
          showSizeChanger: false,
          showTotal: (total) => `Tổng ${total} trang`,
        }}
      />
    </div>
  );
}
