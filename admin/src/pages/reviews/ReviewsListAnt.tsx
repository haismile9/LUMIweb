import { useState, useEffect } from 'react';
import {
  Table,
  Tabs,
  Tag,
  Button,
  Modal,
  Input,
  Image,
  Space,
  Typography,
  Tooltip,
  Badge,
  message,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  MessageOutlined,
  StarFilled,
  DeleteOutlined,
  EyeOutlined,
  ShoppingCartOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { reviewsAPI, IMAGE_BASE_URL } from '@/lib/api';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface Review {
  id: string;
  rating: number;
  title?: string;
  content: string;
  status: string;
  images?: string[];
  isVerifiedPurchase?: boolean;
  product?: { title: string };
  user?: { name?: string; email: string };
  createdAt: string;
}

export default function ReviewsListAnt() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [response, setResponse] = useState('');
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<{ filename: string; url: string } | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [statusFilter]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const data = await reviewsAPI.getAll({ 
        page: 1, 
        limit: 50, 
        status: statusFilter || undefined 
      });
      setReviews(data.data || []);
      
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (error: any) {
      message.error('Không thể tải đánh giá');
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (id: string, status: string) => {
    try {
      await reviewsAPI.moderate(id, status, response || undefined);
      message.success(`Đã ${status === 'APPROVED' ? 'phê duyệt' : 'từ chối'}`);
      setSelectedReview(null);
      setResponse('');
      fetchReviews();
    } catch (error: any) {
      message.error(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleApprovePhoto = async (filename: string) => {
    try {
      await reviewsAPI.approvePhoto(filename);
      message.success('Đã duyệt ảnh và chuyển sang public bucket');
      setPhotoModalVisible(false);
      fetchReviews();
    } catch (error: any) {
      message.error('Lỗi khi duyệt ảnh: ' + error.message);
    }
  };

  const handleDeletePhoto = async (filename: string, bucket: 'pending' | 'public' = 'pending') => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: `Xóa ảnh này khỏi ${bucket} bucket?`,
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: async () => {
        try {
          await reviewsAPI.deletePhoto(filename, bucket);
          message.success('Đã xóa ảnh');
          setPhotoModalVisible(false);
          fetchReviews();
        } catch (error: any) {
          message.error('Lỗi khi xóa ảnh: ' + error.message);
        }
      },
    });
  };

  const renderStars = (rating: number) => {
    return (
      <Space size={2}>
        {[...Array(5)].map((_, i) => (
          <StarFilled
            key={i}
            style={{ 
              fontSize: 14, 
              color: i < rating ? '#fadb14' : '#d9d9d9' 
            }}
          />
        ))}
      </Space>
    );
  };

  const columns: ColumnsType<Review> = [
    {
      title: 'Sản phẩm',
      dataIndex: ['product', 'title'],
      key: 'product',
      width: 200,
      render: (title, record) => (
        <div>
          <Text strong>{title}</Text>
          {record.isVerifiedPurchase && (
            <div style={{ marginTop: 4 }}>
              <Tag icon={<ShoppingCartOutlined />} color="success" style={{ fontSize: 11 }}>
                Đã mua hàng
              </Tag>
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Khách hàng',
      dataIndex: ['user'],
      key: 'user',
      width: 150,
      render: (user) => user?.name || user?.email,
    },
    {
      title: 'Đánh giá',
      dataIndex: 'rating',
      key: 'rating',
      width: 120,
      render: renderStars,
    },
    {
      title: 'Nội dung',
      dataIndex: 'content',
      key: 'content',
      render: (content, record) => (
        <div style={{ maxWidth: 300 }}>
          {record.title && (
            <Text strong style={{ display: 'block', marginBottom: 4 }}>
              {record.title}
            </Text>
          )}
          <Paragraph 
            ellipsis={{ rows: 2 }} 
            style={{ margin: 0, color: '#666' }}
          >
            {content}
          </Paragraph>
          {record.images && record.images.length > 0 && (
            <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
              <Image.PreviewGroup>
                {record.images.slice(0, 3).map((img, idx) => (
                  <Image
                    key={idx}
                    src={`${IMAGE_BASE_URL}${img}`}
                    alt={`Review ${idx + 1}`}
                    width={48}
                    height={48}
                    style={{ objectFit: 'cover', borderRadius: 4, cursor: 'pointer' }}
                    preview={{
                      mask: <EyeOutlined />,
                    }}
                    onClick={() => {
                      setSelectedPhoto({ filename: img, url: `${IMAGE_BASE_URL}${img}` });
                      setPhotoModalVisible(true);
                    }}
                  />
                ))}
              </Image.PreviewGroup>
              {record.images.length > 3 && (
                <div 
                  style={{ 
                    width: 48, 
                    height: 48, 
                    border: '1px solid #d9d9d9', 
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    color: '#666',
                  }}
                >
                  +{record.images.length - 3}
                </div>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => {
        const config: Record<string, { color: string; text: string }> = {
          PENDING: { color: 'default', text: 'Chờ duyệt' },
          APPROVED: { color: 'success', text: 'Đã duyệt' },
          REJECTED: { color: 'error', text: 'Từ chối' },
        };
        const { color, text } = config[status] || config.PENDING;
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: 'Hành động',
      key: 'actions',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {record.status === 'PENDING' && (
            <>
              <Tooltip title="Phê duyệt">
                <Button
                  type="text"
                  icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
                  onClick={() => handleModerate(record.id, 'APPROVED')}
                />
              </Tooltip>
              <Tooltip title="Từ chối">
                <Button
                  type="text"
                  icon={<CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
                  onClick={() => handleModerate(record.id, 'REJECTED')}
                />
              </Tooltip>
              <Tooltip title="Phản hồi">
                <Button
                  type="text"
                  icon={<MessageOutlined />}
                  onClick={() => {
                    setSelectedReview(record);
                    setResponse('');
                  }}
                />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    },
  ];

  const tabItems = [
    {
      key: 'PENDING',
      label: (
        <span>
          Chờ duyệt {counts.pending > 0 && <Badge count={counts.pending} style={{ marginLeft: 8 }} />}
        </span>
      ),
    },
    {
      key: 'APPROVED',
      label: (
        <span>
          Đã duyệt {counts.approved > 0 && <Badge count={counts.approved} showZero style={{ marginLeft: 8 }} />}
        </span>
      ),
    },
    {
      key: 'REJECTED',
      label: (
        <span>
          Từ chối {counts.rejected > 0 && <Badge count={counts.rejected} showZero style={{ marginLeft: 8 }} />}
        </span>
      ),
    },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={3}>Quản lý đánh giá</Title>
        <Text type="secondary">Kiểm duyệt và phản hồi đánh giá khách hàng</Text>
      </div>

      {/* Tabs */}
      <Tabs
        activeKey={statusFilter}
        onChange={setStatusFilter}
        items={tabItems}
        style={{ marginBottom: 16 }}
      />

      {/* Table */}
      <Table
        columns={columns}
        dataSource={reviews}
        rowKey="id"
        loading={loading}
        scroll={{ x: 1200 }}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showTotal: (total) => `Tổng ${total} đánh giá`,
        }}
      />

      {/* Response Modal */}
      <Modal
        title="Phản hồi đánh giá"
        open={!!selectedReview}
        onCancel={() => {
          setSelectedReview(null);
          setResponse('');
        }}
        footer={[
          <Button key="cancel" onClick={() => setSelectedReview(null)}>
            Hủy
          </Button>,
          <Button
            key="approve"
            type="primary"
            onClick={() => selectedReview && handleModerate(selectedReview.id, 'APPROVED')}
          >
            Phê duyệt & Gửi
          </Button>,
        ]}
      >
        <TextArea
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder="Nhập phản hồi..."
          rows={4}
          style={{ marginTop: 16 }}
        />
      </Modal>

      {/* Photo Preview Modal */}
      <Modal
        title="Preview ảnh đánh giá"
        open={photoModalVisible}
        onCancel={() => {
          setPhotoModalVisible(false);
          setSelectedPhoto(null);
        }}
        width={800}
        footer={[
          <Button
            key="approve"
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={() => selectedPhoto && handleApprovePhoto(selectedPhoto.filename)}
          >
            Duyệt ảnh
          </Button>,
          <Button
            key="delete-pending"
            danger
            icon={<DeleteOutlined />}
            onClick={() => selectedPhoto && handleDeletePhoto(selectedPhoto.filename, 'pending')}
          >
            Xóa (Pending)
          </Button>,
          <Button
            key="delete-public"
            danger
            icon={<DeleteOutlined />}
            onClick={() => selectedPhoto && handleDeletePhoto(selectedPhoto.filename, 'public')}
          >
            Xóa (Public)
          </Button>,
        ]}
      >
        {selectedPhoto && (
          <div style={{ textAlign: 'center' }}>
            <img
              src={selectedPhoto.url}
              alt="Review photo"
              style={{ 
                maxWidth: '100%', 
                maxHeight: '60vh', 
                objectFit: 'contain',
                borderRadius: 8,
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
