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
  message,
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
import { pagesAPI } from '@/lib/api';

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

export default function PagesListAnt() {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const response = await pagesAPI.getAll({
        page: currentPage,
        limit: 20,
        search: searchTerm || undefined,
        status: statusFilter || undefined,
      });
      setPages(response.data);
      setTotal(response.pagination.total);
    } catch (error: any) {
      console.error('Error fetching pages:', error);
      message.error(error.message || 'Không thể tải danh sách trang');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPages();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, statusFilter, currentPage]);

  const handleDelete = (id: string) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa trang này?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: async () => {
        try {
          await pagesAPI.delete(id);
          message.success('Đã xóa trang');
          fetchPages();
        } catch (error: any) {
          console.error('Error deleting page:', error);
          message.error(error.message || 'Không thể xóa trang');
        }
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
          onChange={setStatusFilter}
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
