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
  message,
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
import { AutoVariantsManager } from '../components/AutoVariantsManager';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const { Title, Text } = Typography;
const { TextArea } = Input;


export default function ProductEditAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchingProduct, setFetchingProduct] = useState(true);
  const [categories, setCategories] = useState<any[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);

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

      const formattedOptions = (product.options || []).map((opt: any) => ({
        name: opt.name,
        values: (opt.values || []).map((v: any) => v.name),
      }));

      const formattedVariants = (product.variants || []).map((v: any) => {
        const selectedOptionsMap: Record<string, string> = {};
        if (v.selectedOptions && Array.isArray(v.selectedOptions)) {
          v.selectedOptions.forEach((so: any) => {
            selectedOptionsMap[so.name] = so.value;
          });
        }
        return {
          id: v.id,
          title: v.title,
          sku: v.sku || '',
          price: v.price,
          compareAtPrice: v.compareAtPrice || '',
          inventoryQuantity: v.inventoryQuantity || 0,
          selectedOptionsMap,
        };
      });

      form.setFieldsValue({
        title: product.title || '',
        handle: product.handle || '',
        description: product.description || '',
        descriptionHtml: product.descriptionHtml || '',
        categoryId: product.categoryId || '',
        availableForSale: product.availableForSale ?? true,
        status: product.status || 'DRAFT',
        isFeatured: product.isFeatured || false,
        tags: product.tags || [],
        seoTitle: product.seoTitle || '',
        seoDescription: product.seoDescription || '',
        options: formattedOptions,
        variants: formattedVariants.length > 0 ? formattedVariants : [{ title: 'Default', sku: '', price: 0, inventoryQuantity: 0 }],
      });

      setExistingImages(product.images || []);
      
      // Khởi tạo fileList cho Upload component từ ảnh hiện tại
      const initialFileList: UploadFile[] = (product.images || []).map((img: any) => ({
        uid: img.id,
        name: `image-${img.id}`,
        status: 'done',
        url: getImageUrl(img.url),
      }));
      setFileList(initialFileList);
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

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    const handle = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    form.setFieldsValue({ handle });
  };



  // removed manual addVariant, removeVariant, updateVariant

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

      // 2. Tách ảnh cũ được giữ lại từ fileList
      const keptExistingImages = fileList
        .filter((file) => !file.originFileObj)
        .map((file) => existingImages.find((img) => img.id === file.uid))
        .filter(Boolean);

      const allImages = [
        ...keptExistingImages.map((img, idx) => ({
          url: img.url,
          altText: img.altText || values.title,
          position: idx,
        })),
        ...newUploadedImages.map((img, idx) => ({
          ...img,
          position: keptExistingImages.length + idx,
        })),
      ];

      // 3. Prepare JSON data
      const productData = {
        title: values.title,
        handle: values.handle,
        description: values.description || '',
        descriptionHtml: values.descriptionHtml || '',
        categoryId: values.categoryId || '',
        status: values.status || 'DRAFT',
        availableForSale: values.availableForSale ?? true,
        isFeatured: values.isFeatured ?? false,
        tags: values.tags || [],
        seoTitle: values.seoTitle || '',
        seoDescription: values.seoDescription || '',
        images: allImages,
        options: (values.options || [])
          .filter((opt: any) => opt.name && opt.name.trim() !== '')
          .map((opt: any, index: number) => ({
            name: opt.name.trim(),
            position: index,
            values: (opt.values || []).filter((v: string) => v && v.trim() !== '').map((v: string) => v.trim()),
          })),
        variants: (values.variants || []).map((variant: any) => {
          const selectedOptions = (values.options || []).map((opt: any) => ({
            name: opt.name,
            value: (variant.selectedOptionsMap && variant.selectedOptionsMap[opt.name]) || (opt.values && opt.values[0]) || '',
          }));
          
          return {
            id: variant.id,
            title: variant.title,
            sku: variant.sku,
            price: Number(variant.price),
            compareAtPrice: variant.compareAtPrice ? Number(variant.compareAtPrice) : undefined,
            inventoryQuantity: variant.inventoryQuantity || 0,
            selectedOptions: selectedOptions.filter((so: any) => so.value),
          };
        }),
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
                  <Input placeholder="iPhone 15 Pro Max" onChange={handleTitleChange} />
                </Form.Item>

                <Form.Item
                  label="Handle (URL)"
                  name="handle"
                  rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                  extra={`/product/${handleValue || 'slug'}`}
                >
                  <Input placeholder="iphone-15-pro-max" />
                </Form.Item>

                <Form.Item label="Mô tả ngắn" name="description" extra="Sẽ hiển thị trong ô thông tin cạnh tên và giá sản phẩm.">
                  <TextArea rows={3} placeholder="Mô tả tóm tắt..." />
                </Form.Item>

                <Form.Item label="Mô tả chi tiết" name="descriptionHtml" extra="Sẽ hiển thị chi tiết ở phần dưới của trang.">
                  <ReactQuill theme="snow" placeholder="Mô tả chi tiết sản phẩm..." />
                </Form.Item>
              </Card>

              {/* Images */}
              <Card title="Hình ảnh sản phẩm">
                {/* Unified Upload */}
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

              {/* Product Options */}
              <Card 
                title="Biến thể" 
                extra={<span className="text-sm text-gray-500">Thêm biến thể như Màu sắc, Kích thước</span>}
              >
                <Form.List name="options">
                  {(fields, { add, remove }) => (
                    <div className="space-y-4">
                      {fields.map(({ key, name }) => (
                        <div key={key} className="border rounded-lg p-4 space-y-3" style={{ border: '1px solid #d9d9d9', borderRadius: 8, padding: 16, marginBottom: 16, backgroundColor: '#fafafa' }}>
                          <div className="flex items-center justify-between" style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0', paddingBottom: 8, marginBottom: 8 }}>
                            <Text strong style={{ color: '#595959' }}>Biến thể</Text>
                            <Button
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                              onClick={() => remove(name)}
                            />
                          </div>

                          <div>
                            <div style={{ marginBottom: 4 }}>
                              <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>Tên biến thể
                            </div>
                            <Form.Item 
                              name={[name, 'name']} 
                              rules={[{ required: true, message: 'Vui lòng nhập tên biến thể' }]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input placeholder="Màu sắc, Kích thước, v.v." />
                            </Form.Item>
                          </div>

                          <div>
                            <div style={{ marginBottom: 4 }}>
                              <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>Tùy chọn
                            </div>
                            <Form.List name={[name, 'values']}>
                            {(subFields, { add: addSub, remove: removeSub }) => (
                              <div className="space-y-2 mt-3">
                                {subFields.map((subField) => (
                                  <Space.Compact key={subField.key} style={{ width: '100%' }}>
                                    <Form.Item
                                      name={subField.name}
                                      noStyle
                                      rules={[{ required: true, message: 'Vui lòng nhập giá trị' }]}
                                    >
                                      <Input placeholder="Nhập giá trị (VD: Đen)" />
                                    </Form.Item>
                                    <Button
                                      onClick={() => removeSub(subField.name)}
                                      icon={<DeleteOutlined />}
                                    />
                                  </Space.Compact>
                                ))}
                                <Button
                                  type="dashed"
                                  onClick={() => addSub('')}
                                  block
                                  icon={<PlusOutlined />}
                                >
                                  Thêm tùy chọn
                                </Button>
                              </div>
                            )}
                          </Form.List>
                          </div>
                        </div>
                      ))}

                      <Button 
                        type="dashed" 
                        onClick={() => add({ name: '', values: [] })} 
                        block 
                        icon={<PlusOutlined />}
                      >
                        Thêm biến thể
                      </Button>
                    </div>
                  )}
                </Form.List>
              </Card>

              {/* Variants */}
              <Card 
                title="Danh sách SKU"
                extra={<span className="text-sm text-gray-500">Danh sách các phân loại hàng của bạn</span>}
              >
                <Form.Item name="variants" noStyle>
                  <AutoVariantsManager form={form} />
                </Form.Item>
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
