import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Card,
  Switch,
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
import { collectionsAPI } from '@/lib/api';

const { Title } = Typography;
const { TextArea } = Input;

export default function CollectionCreateAnt() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    const handle = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    form.setFieldsValue({ handle });
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);
      await collectionsAPI.create({
        title: values.title,
        handle: values.handle,
        description: values.description || '',
        isVisible: values.isVisible ?? true,
        isFeatured: values.isFeatured ?? false,
      });
      message.success('Đã tạo bộ sưu tập');
      navigate('/collections');
    } catch (error: any) {
      message.error(error.message || 'Có lỗi xảy ra');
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
          onClick={() => navigate('/collections')}
        />
        <Title level={3} style={{ margin: 0 }}>
          Tạo bộ sưu tập mới
        </Title>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          isVisible: true,
          isFeatured: false,
        }}
      >
        <Row gutter={24}>
          {/* Main Content */}
          <Col xs={24} lg={16}>
            <Card title="Thông tin cơ bản">
              <Form.Item
                label="Tên bộ sưu tập"
                name="title"
                rules={[{ required: true, message: 'Vui lòng nhập tên bộ sưu tập' }]}
              >
                <Input
                  placeholder="Ví dụ: Bộ sưu tập Mùa Hè"
                  onChange={handleNameChange}
                />
              </Form.Item>

              <Form.Item
                label="Handle"
                name="handle"
                rules={[{ required: true, message: 'Vui lòng nhập handle' }]}
                extra={`URL thân thiện: /collections/${form.getFieldValue('handle') || 'slug'}`}
              >
                <Input placeholder="bo-suu-tap-mua-he" />
              </Form.Item>

              <Form.Item label="Mô tả" name="description">
                <TextArea
                  rows={5}
                  placeholder="Mô tả ngắn về bộ sưu tập..."
                  showCount
                  maxLength={500}
                />
              </Form.Item>
            </Card>
          </Col>

          {/* Sidebar */}
          <Col xs={24} lg={8}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Card title="Trạng thái">
                <Form.Item
                  name="isVisible"
                  valuePropName="checked"
                  style={{ marginBottom: 16 }}
                >
                  <Space>
                    <Switch />
                    <span>Hiển thị</span>
                  </Space>
                </Form.Item>

                <Form.Item name="isFeatured" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Space>
                    <Switch />
                    <span>Nổi bật</span>
                  </Space>
                </Form.Item>
              </Card>

              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                icon={<SaveOutlined />}
                block
                size="large"
              >
                Tạo bộ sưu tập
              </Button>

              <Button onClick={() => navigate('/collections')} block disabled={loading}>
                Hủy
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
