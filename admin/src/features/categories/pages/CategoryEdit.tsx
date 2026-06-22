import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Card,
  Switch,
  Space,
  Typography,
  message,
  Modal,
  Spin,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { categoriesAPI } from '@/features/categories/services/categoriesApi';

const { Title } = Typography;
const { TextArea } = Input;

export default function CategoryEditAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchCategory();
  }, [id]);

  const fetchCategory = async () => {
    try {
      setLoading(true);
      const category = await categoriesAPI.getById(id!);
      form.setFieldsValue({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        isVisible: category.isVisible,
        seoTitle: category.seo?.title || '',
        seoDescription: category.seo?.description || '',
      });
    } catch (error: any) {
      message.error('Không thể tải danh mục');
      navigate('/categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    setSaving(true);

    try {
      const data = {
        name: values.name,
        slug: values.slug,
        description: values.description || undefined,
        isVisible: values.isVisible ?? true,
        seo: values.seoTitle || values.seoDescription ? {
          title: values.seoTitle || undefined,
          description: values.seoDescription || undefined,
        } : undefined,
      };

      await categoriesAPI.update(id!, data);
      message.success('Đã cập nhật danh mục');
      navigate('/categories');
    } catch (error: any) {
      message.error(error.message || 'Không thể cập nhật');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa danh mục này?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: async () => {
        try {
          await categoriesAPI.delete(id!);
          message.success('Đã xóa danh mục');
          navigate('/categories');
        } catch (error: any) {
          message.error(error.message || 'Có lỗi xảy ra');
        }
      },
    });
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button 
          icon={<ArrowLeftOutlined />} 
          onClick={() => navigate('/categories')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Chỉnh sửa danh mục
        </Title>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {/* Main Info */}
          <Card title="Thông tin chính">
            <Form.Item
              label="Tên danh mục"
              name="name"
              rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
            >
              <Input placeholder="Điện tử" />
            </Form.Item>

            <Form.Item
              label="URL Slug"
              name="slug"
              rules={[{ required: true, message: 'Vui lòng nhập slug' }]}
            >
              <Input placeholder="dien-tu" />
            </Form.Item>

            <Form.Item label="Mô tả" name="description">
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

          {/* SEO */}
          <Card title="SEO">
            <Form.Item label="SEO Title" name="seoTitle">
              <Input placeholder="Tiêu đề SEO..." maxLength={60} showCount />
            </Form.Item>

            <Form.Item label="SEO Description" name="seoDescription">
              <TextArea 
                rows={3} 
                placeholder="Mô tả SEO..." 
                maxLength={160}
                showCount
              />
            </Form.Item>
          </Card>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <Button 
              danger
              icon={<DeleteOutlined />}
              onClick={handleDelete}
            >
              Xóa danh mục
            </Button>
            <Space>
              <Button onClick={() => navigate('/categories')}>
                Hủy
              </Button>
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={saving}
                icon={<SaveOutlined />}
              >
                Lưu thay đổi
              </Button>
            </Space>
          </div>
        </Space>
      </Form>
    </div>
  );
}
