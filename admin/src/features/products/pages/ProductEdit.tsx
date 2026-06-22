import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Card,
  Select,
  Switch,
  Upload,
  Row,
  Col,
  Space,
  Typography,
  Divider,
  InputNumber,
  message,
  Image,
  Spin,
} from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  DeleteOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd';
import { productsAPI } from '@/features/products/services/productsApi';
import { categoriesAPI } from '@/features/categories/services/categoriesApi';
import { getImageUrl } from '@/lib/axios';
import { storageAPI } from '@/features/storage/services/storageApi';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface ProductVariant {
  id?: string;
  title: string;
  sku: string;
  price: string;
  compareAtPrice?: string;
  inventoryQuantity: number;
  selectedOptions?: any[];
}

export default function ProductEditAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchingProduct, setFetchingProduct] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([
    {
      title: 'Default',
      sku: '',
      price: '0',
      compareAtPrice: '',
      inventoryQuantity: 0,
      selectedOptions: [],
    },
  ]);

  const titleValue = Form.useWatch('title', form);
  const handleValue = Form.useWatch('handle', form);

  useEffect(() => {
    if (id) {
      fetchProduct();
      fetchCategories();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      setFetchingProduct(true);
      const product = await productsAPI.getById(id!);

      form.setFieldsValue({
        title: product.title || '',
        handle: product.handle || '',
        description: product.description || '',
        categoryId: product.categoryId || '',
        availableForSale: product.availableForSale ?? true,
        status: product.status || 'DRAFT',
        isFeatured: product.isFeatured || false,
        tags: product.tags || [],
        seoTitle: product.seoTitle || '',
        seoDescription: product.seoDescription || '',
      });

      if (product.variants?.length > 0) {
        setVariants(
          product.variants.map((v: any) => ({
            id: v.id,
            title: v.title,
            sku: v.sku || '',
            price: v.price,
            compareAtPrice: v.compareAtPrice || '',
            inventoryQuantity: v.inventoryQuantity || 0,
            selectedOptions: v.selectedOptions || [],
          }))
        );
      }

      setExistingImages(product.images || []);
    } catch (err: any) {
      console.error('Error fetching product:', err);
      message.error(err.message || 'Không thể tải sản phẩm');
    } finally {
      setFetchingProduct(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await categoriesAPI.getAll({ includeHidden: true, flat: true });
      setCategories(data.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleUploadChange: UploadProps['onChange'] = ({ fileList: newFileList }) => {
    setFileList(newFileList);
  };

  const removeExistingImage = (imageId: string) => {
    setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        title: `Variant ${prev.length + 1}`,
        sku: '',
        price: '0',
        compareAtPrice: '',
        inventoryQuantity: 0,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    if (variants.length === 1) {
      message.warning('Phải có nhất 1 variant');
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: string, value: any) => {
    setVariants((prev) =>
      prev.map((variant, i) =>
        i === index ? { ...variant, [field]: value } : variant
      )
    );
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);

    try {
      // 1. Upload new images first
      let newUploadedImages: { url: string; altText: string; position: number }[] = [];
      
      const filesToUpload = fileList
        .filter((file) => file.originFileObj)
        .map((file) => file.originFileObj as File);

      if (filesToUpload.length > 0) {
        const uploadPromises = filesToUpload.map(async (file, index) => {
          const response = await storageAPI.upload(file);
          return {
            url: response.url,
            altText: values.title,
            position: existingImages.length + index,
          };
        });
        newUploadedImages = await Promise.all(uploadPromises);
      }

      // 2. Combine existing and new images
      const allImages = [
        ...existingImages.map((img, idx) => ({
          url: img.url,
          altText: img.altText || values.title,
          position: idx,
        })),
        ...newUploadedImages,
      ];

      // 3. Prepare JSON data
      const productData = {
        title: values.title,
        handle: values.handle,
        description: values.description || '',
        descriptionHtml: values.description || '',
        categoryId: values.categoryId || '',
        status: values.status || 'DRAFT',
        availableForSale: values.availableForSale ?? true,
        isFeatured: values.isFeatured ?? false,
        tags: values.tags || [],
        seoTitle: values.seoTitle || '',
        seoDescription: values.seoDescription || '',
        images: allImages,
        variants: variants.map((v) => ({
          id: v.id,
          title: v.title,
          sku: v.sku,
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : undefined,
          inventoryQuantity: v.inventoryQuantity,
          selectedOptions: v.selectedOptions || [],
        })),
      };

      await productsAPI.update(id!, productData);

      message.success('Cập nhật sản phẩm thành công!');
      await fetchProduct();
    } catch (err: any) {
      console.error('Error:', err);
      message.error(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingProduct) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>
          <Text type="secondary">Đang tải sản phẩm...</Text>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/products')} />
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Chỉnh sửa sản phẩm
          </Title>
          <Text type="secondary">{titleValue}</Text>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <Row gutter={24}>
          {/* Main Content */}
          <Col xs={24} lg={16}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {/* Basic Info */}
              <Card title="Thông tin cơ bản">
                <Form.Item
                  label="Tên sản phẩm"
                  name="title"
                  rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm' }]}
                >
                  <Input placeholder="iPhone 15 Pro Max" />
                </Form.Item>

                <Form.Item
                  label="Handle (URL)"
                  name="handle"
                  rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                  extra={`/product/${handleValue || 'slug'}`}
                >
                  <Input placeholder="iphone-15-pro-max" />
                </Form.Item>

                <Form.Item label="Mô tả" name="description">
                  <TextArea rows={5} placeholder="Mô tả chi tiết sản phẩm..." />
                </Form.Item>
              </Card>

              {/* Images */}
              <Card title="Hình ảnh sản phẩm">
                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <Text strong style={{ display: 'block', marginBottom: 8 }}>
                      Ảnh hiện tại
                    </Text>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 120px)', gap: 16 }}>
                      {existingImages.map((image) => (
                        <div key={image.id} style={{ position: 'relative' }}>
                          <Image
                            src={getImageUrl(image.url)}
                            alt={image.altText || 'Product'}
                            style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }}
                          />
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            style={{
                              position: 'absolute',
                              top: 8,
                              right: 8,
                            }}
                            onClick={() => removeExistingImage(image.id)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Images */}
                <Upload
                  listType="picture-card"
                  fileList={fileList}
                  onChange={handleUploadChange}
                  beforeUpload={() => false}
                  multiple
                >
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>Thêm ảnh mới</div>
                  </div>
                </Upload>
              </Card>

              {/* Variants */}
              <Card title="Biến thể sản phẩm">
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  {variants.map((variant, index) => (
                    <Card
                      key={index}
                      size="small"
                      title={`Variant ${index + 1}`}
                      extra={
                        variants.length > 1 && (
                          <Button
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            onClick={() => removeVariant(index)}
                          >
                            Xóa
                          </Button>
                        )
                      }
                    >
                      <Row gutter={16}>
                        <Col span={12}>
                          <div style={{ marginBottom: 16 }}>
                            <Text strong>Tên biến thể</Text>
                            <Input
                              value={variant.title}
                              onChange={(e) => updateVariant(index, 'title', e.target.value)}
                              placeholder="Default / Size M / Màu Đỏ"
                              style={{ marginTop: 4 }}
                            />
                          </div>
                        </Col>
                        <Col span={12}>
                          <div style={{ marginBottom: 16 }}>
                            <Text strong>SKU</Text>
                            <Input
                              value={variant.sku}
                              onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                              placeholder="SKU123"
                              style={{ marginTop: 4 }}
                            />
                          </div>
                        </Col>
                        <Col span={8}>
                          <div>
                            <Text strong>Giá *</Text>
                            <InputNumber
                              value={parseFloat(variant.price)}
                              onChange={(value) => updateVariant(index, 'price', String(value || 0))}
                              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              style={{ width: '100%', marginTop: 4 }}
                              min={0}
                            />
                          </div>
                        </Col>
                        <Col span={8}>
                          <div>
                            <Text strong>Giá so sánh</Text>
                            <InputNumber
                              value={variant.compareAtPrice ? parseFloat(variant.compareAtPrice) : undefined}
                              onChange={(value) => updateVariant(index, 'compareAtPrice', value ? String(value) : '')}
                              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                              style={{ width: '100%', marginTop: 4 }}
                              min={0}
                            />
                          </div>
                        </Col>
                        <Col span={8}>
                          <div>
                            <Text strong>Số lượng</Text>
                            <InputNumber
                              value={variant.inventoryQuantity}
                              onChange={(value) => updateVariant(index, 'inventoryQuantity', value || 0)}
                              style={{ width: '100%', marginTop: 4 }}
                              min={0}
                            />
                          </div>
                        </Col>
                      </Row>
                    </Card>
                  ))}

                  <Button type="dashed" onClick={addVariant} icon={<PlusOutlined />} block>
                    Thêm biến thể
                  </Button>
                </Space>
              </Card>

              {/* SEO */}
              <Card title="SEO">
                <Form.Item label="SEO Title" name="seoTitle">
                  <Input placeholder="Tiêu đề SEO..." maxLength={60} showCount />
                </Form.Item>

                <Form.Item label="SEO Description" name="seoDescription">
                  <TextArea rows={3} placeholder="Mô tả SEO..." maxLength={160} showCount />
                </Form.Item>
              </Card>
            </Space>
          </Col>

          {/* Sidebar */}
          <Col xs={24} lg={8}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {/* Status */}
              <Card title="Trạng thái">
                <Form.Item name="status" label="Trạng thái" style={{ marginBottom: 16 }}>
                  <Select>
                    <Select.Option value="ACTIVE">Active</Select.Option>
                    <Select.Option value="DRAFT">Draft</Select.Option>
                    <Select.Option value="ARCHIVED">Archived</Select.Option>
                  </Select>
                </Form.Item>

                <Form.Item name="availableForSale" label="Có thể bán" valuePropName="checked" style={{ marginBottom: 16 }}>
                  <Switch />
                </Form.Item>

                <Form.Item name="isFeatured" label="Sản phẩm nổi bật" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Switch />
                </Form.Item>
              </Card>

              {/* Category */}
              <Card title="Danh mục">
                <Form.Item name="categoryId" style={{ marginBottom: 0 }}>
                  <Select placeholder="Chọn danh mục" allowClear>
                    {categories.map((category) => (
                      <Select.Option key={category.id} value={category.id}>
                        {category.name}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Card>

              {/* Tags */}
              <Card title="Tags">
                <Form.Item name="tags" style={{ marginBottom: 0 }}>
                  <Select mode="tags" placeholder="Nhập tag và Enter" open={false} />
                </Form.Item>
              </Card>

              {/* Actions */}
              <Divider />
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<SaveOutlined />}
                  block
                  size="large"
                >
                  Cập nhật sản phẩm
                </Button>
                <Button onClick={() => navigate('/products')} block disabled={loading}>
                  Hủy
                </Button>
              </Space>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
