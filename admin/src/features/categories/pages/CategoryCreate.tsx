import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  Button,
  Switch,
  Typography,
  Space,
  message,
  Upload,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { categoriesAPI } from '@/features/categories/services/categoriesApi';
import { storageAPI } from '@/features/storage/services/storageApi';
import type { UploadFile, UploadProps } from 'antd';

const { Title } = Typography;
const { TextArea } = Input;

export default function CategoryCreateAnt() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    form.setFieldsValue({ slug });
  };

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    fileList,
    maxCount: 1,
    beforeUpload: () => false,
    onChange: ({ fileList: newFileList }) => setFileList(newFileList),
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);

    try {
      // 1. Upload image if exists
      let imageUrl = undefined;
      if (fileList.length > 0 && fileList[0].originFileObj) {
        const uploadRes = await storageAPI.upload(fileList[0].originFileObj as File);
        imageUrl = uploadRes.url;
      }

      const data = {
        name: values.name,
        slug: values.slug,
        description: values.description || undefined,
        parentId: values.parentId || undefined,
        image: imageUrl, // Sử dụng URL vừa upload
        isVisible: values.isVisible ?? true,
        seo: values.seoTitle || values.seoDescription ? {
          title: values.seoTitle || undefined,
          description: values.seoDescription || undefined,
        } : undefined,
      };

      await categoriesAPI.create(data);
      message.success('Đã tạo danh mục mới');
      navigate('/categories');
    } catch (error: any) {
      console.error('Error creating category:', error);
      message.error(error.message || 'Không thể tạo danh mục');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/categories')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Tạo danh mục mới
        </Title>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ isVisible: true }}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Card title="Thông tin chính">
            <Form.Item
              label="Tên danh mục"
              name="name"
              rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
            >
              <Input 
                placeholder="Điện tử" 
                onChange={handleNameChange}
              />
            </Form.Item>

            <Form.Item
              label="URL Slug"
              name="slug"
              rules={[{ required: true, message: 'Vui lòng nhập slug' }]}
            >
              <Input placeholder="dien-tu" />
            </Form.Item>

            <Form.Item label="Hình ảnh">
              <Upload {...uploadProps}>
                {fileList.length < 1 && (
                  <div>
                    <PlusOutlined />
                    <div style={{ marginTop: 8 }}>Tải ảnh lên</div>
                  </div>
                )}
              </Upload>
            </Form.Item>

            <Form.Item
              label="Mô tả"
              name="description"
            >
              <TextArea 
                rows={4} 
                placeholder="Mô tả ngắn về danh mục..." 
                showCount
                maxLength={500}
              />
            </Form.Item>

            <Form.Item
              label="Hiển thị"
              name="isVisible"
              valuePropName="checked"
            >
              <Switch checkedChildren="Hiện" unCheckedChildren="Ẩn" />
            </Form.Item>
          </Card>

          <Card title="SEO">
            <Form.Item
              label="SEO Title"
              name="seoTitle"
            >
              <Input placeholder="Tiêu đề SEO..." maxLength={60} showCount />
            </Form.Item>

            <Form.Item
              label="SEO Description"
              name="seoDescription"
            >
              <TextArea 
                rows={3} 
                placeholder="Mô tả SEO..." 
                maxLength={160}
                showCount
              />
            </Form.Item>
          </Card>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={() => navigate('/categories')}>
              Hủy
            </Button>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={loading}
              icon={<SaveOutlined />}
            >
              Tạo danh mục
            </Button>
          </div>
        </Space>
      </Form>
    </div>
  );
}
