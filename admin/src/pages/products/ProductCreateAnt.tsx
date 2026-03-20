import { useState, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, InputNumber, Select, Upload, Switch, Space, Tag, Button, Card, Alert } from 'antd';
import type { FormProps, UploadFile, UploadProps } from 'antd';
import { PlusOutlined, InboxOutlined, DeleteOutlined } from '@ant-design/icons';
import { productsAPI, categoriesAPI } from '@/lib/api';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

const { TextArea } = Input;

const CardHeader = ({ children }: { children: ReactNode }) => <div className="mb-4">{children}</div>;
const CardContent = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={className}>{children}</div>
);
const CardTitle = ({ children }: { children: ReactNode }) => <h3 className="text-lg font-semibold">{children}</h3>;
const CardDescription = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-gray-600">{children}</p>
);

interface ProductFormValues {
  title: string;
  handle: string;
  description: string;
  categoryId: string;
  availableForSale: boolean;
  isFeatured: boolean;
  tags: string;
  seoTitle: string;
  seoDescription: string;
}

interface ProductOption {
  name: string;
  values: string[];
}

interface ProductVariant {
  title: string;
  sku: string;
  price: string;
  compareAtPrice?: string;
  inventoryQuantity: number;
  selectedOptions?: { name: string; value: string }[];
}

export default function ProductCreateAnt() {
  const navigate = useNavigate();
  const [form] = Form.useForm<ProductFormValues>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [currentOption, setCurrentOption] = useState({ name: '', value: '' });
  
  const [variants, setVariants] = useState<ProductVariant[]>([
    {
      title: 'Default',
      sku: '',
      price: '0',
      compareAtPrice: '',
      inventoryQuantity: 0,
    },
  ]);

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
    beforeUpload: () => false, // Prevent auto upload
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

  // Options management
  const addOption = () => {
    if (!currentOption.name.trim()) {
      toast.error('Vui lòng nhập tên tùy chọn');
      return;
    }
    
    const existingOption = options.find(opt => opt.name === currentOption.name);
    if (existingOption) {
      toast.error('Tên tùy chọn đã tồn tại');
      return;
    }

    setOptions([...options, { name: currentOption.name, values: [] }]);
    setCurrentOption({ name: '', value: '' });
  };

  const removeOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const addOptionValue = (optionIndex: number) => {
    if (!currentOption.value.trim()) {
      toast.error('Vui lòng nhập giá trị');
      return;
    }

    const newOptions = [...options];
    if (newOptions[optionIndex].values.includes(currentOption.value)) {
      toast.error('Giá trị đã tồn tại');
      return;
    }

    newOptions[optionIndex].values.push(currentOption.value.trim());
    setOptions(newOptions);
    setCurrentOption({ ...currentOption, value: '' });
  };

  const removeOptionValue = (optionIndex: number, valueIndex: number) => {
    const newOptions = [...options];
    newOptions[optionIndex].values = newOptions[optionIndex].values.filter((_, i) => i !== valueIndex);
    setOptions(newOptions);
  };

  // Variants management
  const addVariant = () => {
    setVariants([
      ...variants,
      {
        title: `Variant ${variants.length + 1}`,
        sku: '',
        price: '0',
        compareAtPrice: '',
        inventoryQuantity: 0,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    if (variants.length === 1) {
      toast.error('Phải có ít nhất 1 variant');
      return;
    }
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: string, value: any) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    setVariants(newVariants);
  };

  const onFinish: FormProps<ProductFormValues>['onFinish'] = async (values) => {
    setLoading(true);
    setError('');

    try {
      const submitData = new FormData();

      submitData.append('title', values.title);
      submitData.append('handle', values.handle);
      submitData.append('description', values.description || '');
      submitData.append('categoryId', values.categoryId);
      submitData.append('availableForSale', String(values.availableForSale));
      submitData.append('isFeatured', String(values.isFeatured));
      submitData.append('tags', values.tags || '');
      submitData.append('seoTitle', values.seoTitle || '');
      submitData.append('seoDescription', values.seoDescription || '');

      // Options
      const optionsData = options.map((opt, index) => ({
        name: opt.name,
        position: index,
        values: opt.values.map((val, vIndex) => ({
          name: val,
          position: vIndex,
        })),
      }));

      // Variants
      const variantsData = variants.map((variant) => {
        const selectedOptions = options.map((opt) => ({
          name: opt.name,
          value: variant.selectedOptions?.find((so) => so.name === opt.name)?.value || opt.values[0] || '',
        }));
        
        return {
          ...variant,
          selectedOptions: selectedOptions.filter((so) => so.value),
        };
      });

      submitData.append('options', JSON.stringify(optionsData));
      submitData.append('variants', JSON.stringify(variantsData));

      // Images
      fileList.forEach((file) => {
        if (file.originFileObj) {
          submitData.append('images', file.originFileObj);
        }
      });

      await productsAPI.create(submitData);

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
          isFeatured: false,
        }}
      >
        {error && (
          <Alert type="error" message={error} showIcon className="mb-4" />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Thông tin cơ bản</CardTitle>
              </CardHeader>
              <CardContent>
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
                  extra={`/product/${form.getFieldValue('handle') || 'slug'}`}
                >
                  <Input />
                </Form.Item>

                <Form.Item
                  label="Mô tả"
                  name="description"
                >
                  <TextArea rows={5} />
                </Form.Item>
              </CardContent>
            </Card>

            {/* Images */}
            <Card>
              <CardHeader>
                <CardTitle>Hình ảnh sản phẩm</CardTitle>
              </CardHeader>
              <CardContent>
                <Upload.Dragger {...uploadProps} multiple>
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined />
                  </p>
                  <p className="ant-upload-text">Click hoặc kéo thả ảnh vào đây</p>
                  <p className="ant-upload-hint">
                    Hỗ trợ upload nhiều ảnh cùng lúc
                  </p>
                </Upload.Dragger>
              </CardContent>
            </Card>

            {/* Product Options */}
            <Card>
              <CardHeader>
                <CardTitle>Tùy chọn sản phẩm</CardTitle>
                <CardDescription>
                  Tạo các tùy chọn như Màu sắc, Kích thước
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Space.Compact style={{ width: '100%' }}>
                  <Input
                    placeholder="Tên tùy chọn (VD: Màu sắc)"
                    value={currentOption.name}
                    onChange={(e) => setCurrentOption({ ...currentOption, name: e.target.value })}
                  />
                  <Button type="primary" onClick={addOption}>
                    Thêm tùy chọn
                  </Button>
                </Space.Compact>

                {options.map((option, optIndex) => (
                  <div key={optIndex} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{option.name}</h4>
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => removeOption(optIndex)}
                      />
                    </div>

                    <Space.Compact style={{ width: '100%' }}>
                      <Input
                        placeholder="Nhập giá trị"
                        value={currentOption.value}
                        onChange={(e) => setCurrentOption({ ...currentOption, value: e.target.value })}
                        onPressEnter={() => addOptionValue(optIndex)}
                      />
                      <Button onClick={() => addOptionValue(optIndex)}>
                        <PlusOutlined />
                      </Button>
                    </Space.Compact>

                    <div className="flex flex-wrap gap-2">
                      {option.values.map((value, vIndex) => (
                        <Tag
                          key={vIndex}
                          closable
                          onClose={() => removeOptionValue(optIndex, vIndex)}
                        >
                          {value}
                        </Tag>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Variants */}
            <Card>
              <CardHeader>
                <CardTitle>Biến thể sản phẩm</CardTitle>
                <CardDescription>
                  Thêm các biến thể dựa trên các tùy chọn đã tạo
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {variants.map((variant, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Variant {index + 1}</h4>
                      {variants.length > 1 && (
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => removeVariant(index)}
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Tên biến thể</label>
                        <Input
                          value={variant.title}
                          onChange={(e) => updateVariant(index, 'title', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">SKU</label>
                        <Input
                          value={variant.sku}
                          onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                        />
                      </div>
                    </div>

                    {options.length > 0 && (
                      <div className="grid grid-cols-2 gap-4">
                        {options.map((option, optIdx) => (
                          <div key={optIdx}>
                            <label className="text-sm font-medium">{option.name}</label>
                            <Select
                              className="w-full"
                              value={variant.selectedOptions?.find(so => so.name === option.name)?.value || ''}
                              onChange={(value) => {
                                const newSelectedOptions = variant.selectedOptions || [];
                                const existingIndex = newSelectedOptions.findIndex(so => so.name === option.name);
                                
                                if (existingIndex >= 0) {
                                  newSelectedOptions[existingIndex].value = value;
                                } else {
                                  newSelectedOptions.push({ name: option.name, value });
                                }
                                
                                updateVariant(index, 'selectedOptions', newSelectedOptions);
                              }}
                            >
                              {option.values.map((val) => (
                                <Select.Option key={val} value={val}>
                                  {val}
                                </Select.Option>
                              ))}
                            </Select>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium">Giá *</label>
                        <InputNumber
                          className="w-full"
                          value={Number(variant.price)}
                          onChange={(value) => updateVariant(index, 'price', String(value || 0))}
                          min={0}
                          formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={(value) => Number(value!.replace(/,/g, ''))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Giá so sánh</label>
                        <InputNumber
                          className="w-full"
                          value={variant.compareAtPrice ? Number(variant.compareAtPrice) : undefined}
                          onChange={(value) => updateVariant(index, 'compareAtPrice', value ? String(value) : '')}
                          min={0}
                          formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={(value) => Number(value!.replace(/,/g, ''))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Tồn kho</label>
                        <InputNumber
                          className="w-full"
                          value={variant.inventoryQuantity}
                          onChange={(value) => updateVariant(index, 'inventoryQuantity', value || 0)}
                          min={0}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <Button type="dashed" onClick={addVariant} block icon={<PlusOutlined />}>
                  Thêm biến thể
                </Button>
              </CardContent>
            </Card>

            {/* SEO */}
            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent>
                <Form.Item label="SEO Title" name="seoTitle">
                  <Input />
                </Form.Item>
                <Form.Item label="SEO Description" name="seoDescription">
                  <TextArea rows={3} />
                </Form.Item>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Trạng thái</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Danh mục</CardTitle>
              </CardHeader>
              <CardContent>
                <Form.Item name="categoryId" rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}>
                  <Select placeholder="Chọn danh mục">
                    {categories.map((category) => (
                      <Select.Option key={category.id} value={category.id}>
                        {category.name}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <Form.Item name="tags">
                  <Input placeholder="Ngăn cách bằng dấu phẩy" />
                </Form.Item>
              </CardContent>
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
