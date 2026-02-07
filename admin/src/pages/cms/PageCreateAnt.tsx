import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { pagesAPI } from '@/lib/api';

const { Title } = Typography;
const { TextArea } = Input;

export default function PageCreateAnt() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    const handle = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    form.setFieldsValue({ handle });
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);

    try {
      await pagesAPI.create({
        title: values.title,
        handle: values.handle,
        body: values.body,
        bodySummary: values.bodySummary || '',
        status: values.status || 'DRAFT',
        seoTitle: values.seoTitle || '',
        seoDescription: values.seoDescription || '',
      });
      message.success('Đã tạo trang mới');
      navigate('/cms');
    } catch (error: any) {
      console.error('Error creating page:', error);
      message.error(error.message || 'Không thể tạo trang');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/cms')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Tạo trang mới
        </Title>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ status: 'DRAFT' }}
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
                  <Input
                    placeholder="Về chúng tôi"
                    onChange={handleTitleChange}
                  />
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
                  loading={loading}
                  icon={<SaveOutlined />}
                  block
                  size="large"
                >
                  Tạo trang
                </Button>
                <Button
                  onClick={() => navigate('/cms')}
                  block
                  disabled={loading}
                >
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
