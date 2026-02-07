import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Card,
  Select,
  Space,
  Typography,
  Row,
  Col,
  message,
  Modal,
  Spin,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { pagesAPI } from '@/lib/api';

const { Title } = Typography;
const { TextArea } = Input;

export default function PageEditAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchPage();
  }, [id]);

  const fetchPage = async () => {
    try {
      setLoading(true);
      const page = await pagesAPI.getById(id!);
      form.setFieldsValue({
        title: page.title,
        handle: page.handle,
        body: page.body,
        bodySummary: page.bodySummary || '',
        status: page.status,
        seoTitle: page.seoTitle || '',
        seoDescription: page.seoDescription || '',
      });
    } catch (error: any) {
      console.error('Error fetching page:', error);
      message.error(error.message || 'Không thể tải trang');
      navigate('/cms');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    setSaving(true);

    try {
      await pagesAPI.update(id!, {
        title: values.title,
        handle: values.handle,
        body: values.body,
        bodySummary: values.bodySummary || '',
        status: values.status,
        seoTitle: values.seoTitle || '',
        seoDescription: values.seoDescription || '',
      });
      message.success('Đã cập nhật trang');
      navigate('/cms');
    } catch (error: any) {
      console.error('Error updating page:', error);
      message.error(error.message || 'Không thể cập nhật trang');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Xác nhận xóa',
      content: 'Bạn có chắc muốn xóa trang này?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okType: 'danger',
      onOk: async () => {
        try {
          await pagesAPI.delete(id!);
          message.success('Đã xóa trang');
          navigate('/cms');
        } catch (error: any) {
          console.error('Error deleting page:', error);
          message.error(error.message || 'Không thể xóa trang');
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
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/cms')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Chỉnh sửa trang
        </Title>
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
              {/* Content */}
              <Card title="Nội dung">
                <Form.Item
                  label="Tiêu đề"
                  name="title"
                  rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
                >
                  <Input placeholder="Về chúng tôi" />
                </Form.Item>

                <Form.Item
                  label="URL Handle"
                  name="handle"
                  rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                  extra={`URL: /pages/${form.getFieldValue('handle') || 'handle'}`}
                >
                  <Input placeholder="about-us" />
                </Form.Item>

                <Form.Item label="Mô tả ngắn" name="bodySummary">
                  <TextArea
                    rows={3}
                    placeholder="Mô tả ngắn gọn về trang..."
                    showCount
                    maxLength={200}
                  />
                </Form.Item>

                <Form.Item
                  label="Nội dung trang"
                  name="body"
                  rules={[{ required: true, message: 'Vui lòng nhập nội dung' }]}
                  extra="Hỗ trợ HTML. Sử dụng các thẻ như <h2>, <p>, <ul>, <img>..."
                >
                  <TextArea
                    rows={15}
                    placeholder="Nhập nội dung trang (hỗ trợ HTML)..."
                  />
                </Form.Item>
              </Card>

              {/* SEO */}
              <Card title="SEO">
                <Form.Item label="SEO Title" name="seoTitle">
                  <Input
                    placeholder="Tiêu đề hiển thị trên Google"
                    maxLength={60}
                    showCount
                  />
                </Form.Item>

                <Form.Item label="SEO Description" name="seoDescription">
                  <TextArea
                    rows={3}
                    placeholder="Mô tả hiển thị trên Google"
                    maxLength={160}
                    showCount
                  />
                </Form.Item>
              </Card>
            </Space>
          </Col>

          {/* Sidebar */}
          <Col xs={24} lg={8}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              {/* Status */}
              <Card title="Trạng thái">
                <Form.Item
                  label="Trạng thái xuất bản"
                  name="status"
                  style={{ marginBottom: 0 }}
                >
                  <Select>
                    <Select.Option value="DRAFT">Nháp</Select.Option>
                    <Select.Option value="PUBLISHED">Công khai</Select.Option>
                    <Select.Option value="ARCHIVED">Lưu trữ</Select.Option>
                  </Select>
                </Form.Item>
              </Card>

              {/* Actions */}
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={saving}
                  icon={<SaveOutlined />}
                  block
                  size="large"
                >
                  Cập nhật trang
                </Button>
                <Button
                  onClick={() => navigate('/cms')}
                  block
                  disabled={saving}
                >
                  Hủy
                </Button>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleDelete}
                  block
                >
                  Xóa trang
                </Button>
              </Space>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
