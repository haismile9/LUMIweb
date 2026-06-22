import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Form,
  Input,
  Button,
  Card,
  Switch,
  Space,
  Typography,
  Modal,
  Spin,
  Image,
  Empty,
  List,
  Row,
  Col,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  DeleteOutlined,
  PlusOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import { productsAPI } from '@/features/products/services/productsApi';
import {
  useCollectionDetailQuery,
  useUpdateCollectionMutation,
  useDeleteCollectionMutation,
  useAddProductToCollectionMutation,
  useRemoveProductFromCollectionMutation,
} from '../hooks/useCollections';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Search } = Input;

export default function CollectionEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Custom Hooks
  const { data: collectionData, isLoading: loading, error } = useCollectionDetailQuery(id);
  const updateMutation = useUpdateCollectionMutation();
  const deleteMutation = useDeleteCollectionMutation(() => {
    navigate('/collections');
  });
  const addProductMutation = useAddProductToCollectionMutation();
  const removeProductMutation = useRemoveProductFromCollectionMutation();

  // Fetch available products for search picker
  const { data: productsData } = useQuery({
    queryKey: ['available-products'],
    queryFn: () => productsAPI.getAll({ limit: 100 }),
  });

  const collection = collectionData?.collection;
  const products = collection?.products || [];
  const availableProducts = productsData?.products || [];

  useEffect(() => {
    if (collection) {
      form.setFieldsValue({
        title: collection.title || collection.name,
        handle: collection.handle || collection.slug,
        description: collection.description || '',
        isVisible: collection.isVisible,
        isFeatured: collection.isFeatured,
      });
    }
  }, [collection, form]);

  useEffect(() => {
    if (error) {
      console.error('Error fetching collection:', error);
      message.error('Không thể tải bộ sưu tập');
      navigate('/collections');
    }
  }, [error, navigate]);

  const handleUpdate = async (values: any) => {
    updateMutation.mutate({
      id: id!,
      data: {
        title: values.title,
        handle: values.handle,
        description: values.description || '',
        isVisible: values.isVisible ?? true,
        isFeatured: values.isFeatured ?? false,
      },
    });
  };

  const handleAddProduct = async (productId: number) => {
    addProductMutation.mutate({
      id: id!,
      productIds: [String(productId)],
    });
  };

  const handleRemoveProduct = async (productId: number) => {
    removeProductMutation.mutate({
      id: id!,
      productIds: [String(productId)],
    });
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Xóa bộ sưu tập này? Sản phẩm sẽ không bị xóa.',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: () => {
        deleteMutation.mutate(id!);
      },
    });
  };

  const filteredAvailableProducts = availableProducts
    .filter((p: any) => !products.find((cp: any) => cp.id === p.id))
    .filter((p: any) =>
      (p.name || p.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/collections')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Chỉnh sửa bộ sưu tập
        </Title>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleUpdate}
      >
        <Row gutter={24}>
          {/* Main Content */}
          <Col xs={24} lg={16}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {/* Basic Info */}
              <Card title="Thông tin cơ bản">
                <Form.Item
                  label="Tên bộ sưu tập"
                  name="title"
                  rules={[{ required: true, message: 'Vui lòng nhập tên' }]}
                >
                  <Input placeholder="Bộ sưu tập Mùa Hè" />
                </Form.Item>

                <Form.Item
                  label="Handle"
                  name="handle"
                  rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                  extra={`URL: /collections/${form.getFieldValue('handle') || 'slug'}`}
                >
                  <Input placeholder="bo-suu-tap-mua-he" />
                </Form.Item>

                <Form.Item label="Mô tả" name="description">
                  <TextArea rows={5} placeholder="Mô tả ngắn..." showCount maxLength={500} />
                </Form.Item>
              </Card>

              {/* Products */}
              <Card
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Sản phẩm ({products.length})</span>
                    <Button
                      type="primary"
                      size="small"
                      icon={<PlusOutlined />}
                      onClick={() => setShowProductPicker(!showProductPicker)}
                    >
                      Thêm sản phẩm
                    </Button>
                  </div>
                }
              >
                {showProductPicker && (
                  <div style={{ marginBottom: 16, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
                    <Search
                      placeholder="Tìm kiếm sản phẩm..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{ marginBottom: 12 }}
                    />
                    <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                      <List
                        dataSource={filteredAvailableProducts}
                        renderItem={(product: any) => (
                          <List.Item
                            onClick={() => {
                              handleAddProduct(product.id);
                              setSearchQuery('');
                            }}
                            style={{ cursor: 'pointer', padding: 8 }}
                          >
                            <List.Item.Meta
                              avatar={
                                product.images?.[0] && (
                                  <Image
                                    src={product.images[0].url}
                                    alt={product.name || product.title}
                                    width={48}
                                    height={48}
                                    style={{ objectFit: 'cover', borderRadius: 4 }}
                                    preview={false}
                                  />
                                )
                              }
                              title={product.name || product.title}
                              description={`${product.price?.toLocaleString()}đ`}
                            />
                            <Button size="small">Thêm</Button>
                          </List.Item>
                        )}
                      />
                    </div>
                  </div>
                )}

                {products.length === 0 ? (
                  <Empty description="Chưa có sản phẩm nào" />
                ) : (
                  <List
                    dataSource={products}
                    renderItem={(product: any) => (
                      <List.Item
                        actions={[
                          <Button
                            type="text"
                            danger
                            icon={<CloseOutlined />}
                            onClick={() => handleRemoveProduct(product.id)}
                            loading={removeProductMutation.isPending && removeProductMutation.variables?.productIds[0] === product.id.toString()}
                          />,
                        ]}
                      >
                        <List.Item.Meta
                          avatar={
                            product.images?.[0] && (
                              <Image
                                src={product.images[0].url}
                                alt={product.name || product.title}
                                width={48}
                                height={48}
                                style={{ objectFit: 'cover', borderRadius: 4 }}
                                preview={false}
                              />
                            )
                          }
                          title={product.name || product.title}
                          description={`${product.price?.toLocaleString()}đ`}
                        />
                      </List.Item>
                    )}
                  />
                )}
              </Card>
            </Space>
          </Col>

          {/* Sidebar */}
          <Col xs={24} lg={8}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {/* Status */}
              <Card title="Trạng thái">
                <Form.Item name="isVisible" valuePropName="checked" style={{ marginBottom: 16 }}>
                  <Space>
                    <Switch />
                    <Text>Hiển thị</Text>
                  </Space>
                </Form.Item>

                <Form.Item name="isFeatured" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Space>
                    <Switch />
                    <Text>Nổi bật</Text>
                  </Space>
                </Form.Item>
              </Card>

              {/* Actions */}
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={updateMutation.isPending}
                  icon={<SaveOutlined />}
                  block
                  size="large"
                >
                  Cập nhật
                </Button>
                <Button onClick={() => navigate('/collections')} block disabled={updateMutation.isPending}>
                  Hủy
                </Button>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleDelete}
                  loading={deleteMutation.isPending}
                  block
                >
                  Xóa bộ sưu tập
                </Button>
              </Space>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
