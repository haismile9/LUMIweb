import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Table,
  Button,
  Input,
  Card,
  Space,
  Tag,
  Typography,
  Modal,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  StarFilled,
  SearchOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useCollectionsQuery, useDeleteCollectionMutation } from '../hooks/useCollections';

const { Title, Text } = Typography;

interface Collection {
  id: number;
  title?: string;
  name?: string;
  handle?: string;
  slug?: string;
  isVisible: boolean;
  isFeatured?: boolean;
  _count?: { products?: number };
}

export default function CollectionsList() {
  const [searchQuery, setSearchQuery] = useState('');

  // TanStack Query to fetch collections
  const { data, isLoading: loading, error } = useCollectionsQuery();
  const deleteMutation = useDeleteCollectionMutation();

  const collections: Collection[] = data?.collections || data?.data || [];

  useEffect(() => {
    if (error) {
      console.error('Error fetching collections:', error);
    }
  }, [error]);

  const handleDelete = (id: number) => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Xóa bộ sưu tập này? Sản phẩm sẽ không bị xóa.',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: () => deleteMutation.mutateAsync(id.toString()),
    });
  };

  const filteredCollections = collections.filter((col) =>
    (col.title || col.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns: ColumnsType<Collection> = [
    {
      title: 'Tên',
      dataIndex: 'title',
      key: 'title',
      render: (title, record) => (
        <Space size="small">
          <Text strong>{title || record.name}</Text>
          {record.isFeatured && (
            <StarFilled style={{ color: '#fadb14', fontSize: 16 }} />
          )}
        </Space>
      ),
    },
    {
      title: 'Slug',
      dataIndex: 'handle',
      key: 'handle',
      render: (handle, record) => (
        <Tag style={{ fontFamily: 'monospace' }}>
          {handle || record.slug}
        </Tag>
      ),
    },
    {
      title: 'Sản phẩm',
      dataIndex: ['_count', 'products'],
      key: 'products',
      width: 120,
      render: (count) => <Tag color="blue">{count || 0} sản phẩm</Tag>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isVisible',
      key: 'isVisible',
      width: 120,
      render: (isVisible) =>
        isVisible ? (
          <Tag icon={<EyeOutlined />} color="success">
            Hiển thị
          </Tag>
        ) : (
          <Tag icon={<EyeInvisibleOutlined />} color="default">
            Ẩn
          </Tag>
        ),
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="Chỉnh sửa">
            <Link to={`/collections/edit/${record.id}`}>
              <Button type="text" icon={<EditOutlined />} />
            </Link>
          </Tooltip>
          <Tooltip title="Xóa">
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDelete(record.id)}
              loading={deleteMutation.isPending && deleteMutation.variables === record.id.toString()}
            />
          </Tooltip>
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
            Bộ sưu tập
          </Title>
          <Text type="secondary">Quản lý các bộ sưu tập sản phẩm</Text>
        </div>
        <Link to="/collections/create">
          <Button type="primary" icon={<PlusOutlined />}>
            Tạo bộ sưu tập
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card style={{ marginBottom: 16 }}>
        <Input
          placeholder="Tìm kiếm bộ sưu tập..."
          prefix={<SearchOutlined />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ maxWidth: 400 }}
        />
      </Card>

      {/* Table */}
      <Card title={`Danh sách bộ sưu tập (${filteredCollections.length})`}>
        <Table
          columns={columns}
          dataSource={filteredCollections}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showTotal: (total) => `Tổng ${total} bộ sưu tập`,
          }}
        />
      </Card>
    </div>
  );
}
