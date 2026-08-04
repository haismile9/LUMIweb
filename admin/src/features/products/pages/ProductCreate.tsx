import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Select, Upload, Switch, Space, Button, Card, Alert } from 'antd';
import type { FormProps, UploadFile, UploadProps } from 'antd';
import { PlusOutlined, InboxOutlined, DeleteOutlined } from '@ant-design/icons';
import { productsAPI } from '@/features/products/services/productsApi';
import { categoriesAPI } from '@/features/categories/services/categoriesApi';
import { storageAPI } from '@/features/storage/services/storageApi';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { AutoVariantsManager } from '../components/AutoVariantsManager';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const { TextArea } = Input;

interface ProductFormValues {
  title: string;
  handle: string;
  description: string;
  descriptionHtml: string;
  categoryId: string;
  status: string;
  availableForSale: boolean;
  isFeatured: boolean;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  options: { name: string; values: string[] }[];
  variants: {
    title: string;
    sku: string;
    price: number;
    compareAtPrice?: number;
    inventoryQuantity: number;
    selectedOptionsMap?: Record<string, string>;
  }[];
}

export default function ProductCreateAnt() {
  const navigate = useNavigate();
  const [form] = Form.useForm<ProductFormValues>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const handleValue = Form.useWatch('handle', form);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await categoriesAPI.getAll({ includeHidden: true, flat: true });
      setCategories(data.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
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

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    fileList: fileList,
    beforeUpload: (file) => {
      const isImage = file.type.startsWith('image/');
      if (!isImage) {
        toast.error('Chỉ chấp nhận file ảnh');
        return Upload.LIST_IGNORE;
      }
      const isLt5M = file.size / 1024 / 1024 < 5;
      if (!isLt5M) {
        toast.error('Ảnh phải nhỏ hơn 5MB');
        return Upload.LIST_IGNORE;
      }
      return false; // Prevent auto upload
    },
    onChange: ({ fileList: newFileList }) => {
      setFileList(newFileList);
    },
    onPreview: async (file) => {
      let src = file.url as string;
      if (!src) {
        src = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.readAsDataURL(file.originFileObj as Blob);
          reader.onload = () => resolve(reader.result as string);
        });
      }
      const image = new Image();
      image.src = src;
      const imgWindow = window.open(src);
      imgWindow?.document.write(image.outerHTML);
    },
  };

  const onFinish: FormProps<ProductFormValues>['onFinish'] = async (values) => {
    setLoading(true);
    setError('');

    try {
      let uploadedImages: { url: string; altText: string; position: number }[] = [];
      
      const filesToUpload = fileList
        .filter((file) => file.originFileObj)
        .map((file) => file.originFileObj as File);

      if (filesToUpload.length > 0) {
        const uploadPromises = filesToUpload.map(async (file, index) => {
          const response = await storageAPI.upload(file);
          return {
            url: response.url,
            altText: values.title,
            position: index,
          };
        });
        
        const uploadResults = await Promise.allSettled(uploadPromises);
        uploadedImages = uploadResults
          .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
          .map(r => r.value);
        
        const failedCount = uploadResults.filter(r => r.status === 'rejected').length;
        if (failedCount > 0) toast.warning(`${failedCount} ảnh upload thất bại`);
      }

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
        images: uploadedImages,
        options: (values.options || [])
          .filter((opt: any) => opt.name && opt.name.trim() !== '')
          .map((opt: any, index: number) => ({
            name: opt.name.trim(),
            position: index,
            values: (opt.values || []).filter((v: string) => v && v.trim() !== '').map((v: string) => v.trim()),
          })),
        variants: (values.variants || []).map((variant) => {
          const selectedOptions = (values.options || []).map((opt) => ({
            name: opt.name,
            value: (variant.selectedOptionsMap && variant.selectedOptionsMap[opt.name]) || (opt.values && opt.values[0]) || '',
          }));
          
          return {
            title: variant.title,
            sku: variant.sku,
            price: Number(variant.price),
            compareAtPrice: variant.compareAtPrice ? Number(variant.compareAtPrice) : undefined,
            inventoryQuantity: variant.inventoryQuantity || 0,
            selectedOptions: selectedOptions.filter((so) => so.value),
          };
        }),
      };

      await productsAPI.create(productData);

      toast.success('Tạo sản phẩm thành công!');
      navigate('/products');
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message || 'Có lỗi xảy ra');
      toast.error(err.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/products')} />
        <div>
          <h1 className="text-3xl font-bold">Thêm sản phẩm mới</h1>
          <p className="text-gray-600 mt-1">Tạo sản phẩm mới cho cửa hàng</p>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          availableForSale: true,
          status: 'ACTIVE',
          isFeatured: false,
          options: [],
          variants: [
            {
              title: 'Default',
              sku: '',
              price: 0,
              inventoryQuantity: 0,
            },
          ],
        }}
      >
        {error && (
          <Alert type="error" title={error} showIcon className="mb-4" />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card title="Thông tin cơ bản">
              <Form.Item
                label="Tên sản phẩm"
                name="title"
                rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm' }]}
              >
                <Input onChange={handleTitleChange} />
              </Form.Item>

              <Form.Item
                label="Handle (URL)"
                name="handle"
                rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                extra={`/product/${handleValue || 'slug'}`}
              >
                <Input />
              </Form.Item>

              <Form.Item
                label="Mô tả ngắn"
                name="description"
                extra="Sẽ hiển thị trong ô thông tin cạnh tên và giá sản phẩm."
              >
                <TextArea rows={3} placeholder="Mô tả tóm tắt..." />
              </Form.Item>

              <Form.Item
                label="Mô tả chi tiết"
                name="descriptionHtml"
                extra="Sẽ hiển thị chi tiết ở phần dưới của trang."
              >
                <ReactQuill theme="snow" placeholder="Nhập mô tả chi tiết, đặc điểm nổi bật..." />
              </Form.Item>
            </Card>

            {/* Images */}
            <Card title="Hình ảnh sản phẩm">
              <Upload.Dragger {...uploadProps} multiple>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">Click hoặc kéo thả ảnh vào đây</p>
                <p className="ant-upload-hint">
                  Hỗ trợ upload nhiều ảnh cùng lúc (Tối đa 5MB)
                </p>
              </Upload.Dragger>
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
                      <div key={key} className="border rounded-lg p-4 space-y-3 bg-gray-50">
                        <div className="flex items-center justify-between border-b pb-2">
                          <h4 className="font-medium text-gray-700">Biến thể</h4>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => remove(name)}
                          />
                        </div>

                        <div>
                          <div className="mb-1">
                            <span className="text-red-500 mr-1">*</span>Tên biến thể
                          </div>
                          <Form.Item 
                            name={[name, 'name']} 
                            rules={[{ required: true, message: 'Vui lòng nhập tên biến thể' }]}
                            className="mb-0"
                          >
                            <Input placeholder="Màu sắc, Kích thước, v.v." />
                          </Form.Item>
                        </div>

                        <div>
                          <div className="mb-1">
                            <span className="text-red-500 mr-1">*</span>Tùy chọn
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
                <Input />
              </Form.Item>
              <Form.Item label="SEO Description" name="seoDescription">
                <TextArea rows={3} />
              </Form.Item>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card title="Trạng thái">
              <Form.Item name="status" label="Trạng thái">
                <Select>
                  <Select.Option value="ACTIVE">Active</Select.Option>
                  <Select.Option value="DRAFT">Draft</Select.Option>
                  <Select.Option value="ARCHIVED">Archived</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="availableForSale"
                valuePropName="checked"
                label="Có thể bán"
              >
                <Switch />
              </Form.Item>

              <Form.Item
                name="isFeatured"
                valuePropName="checked"
                label="Sản phẩm nổi bật"
              >
                <Switch />
              </Form.Item>
            </Card>

            <Card title="Danh mục">
              <Form.Item name="categoryId" rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}>
                <Select placeholder="Chọn danh mục">
                  {categories.map((category) => (
                    <Select.Option key={category.id} value={category.id}>
                      {category.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Card>

            <Card title="Tags">
              <Form.Item name="tags">
                <Select
                  mode="tags"
                  placeholder="Nhập tag và Enter"
                  style={{ width: '100%' }}
                  open={false}
                />
              </Form.Item>
            </Card>

            <div className="sticky top-6 space-y-2">
              <Button type="primary" htmlType="submit" className="w-full" disabled={loading}>
                {loading ? 'Đang xử lý...' : 'Tạo sản phẩm'}
              </Button>
              <Button
                htmlType="button"
                className="w-full"
                onClick={() => navigate('/products')}
                disabled={loading}
              >
                Hủy
              </Button>
            </div>
          </div>
        </div>
      </Form>
    </div>
  );
}
