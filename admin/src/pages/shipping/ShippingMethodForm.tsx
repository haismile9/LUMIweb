import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  InputNumber,
  Button,
  Switch,
  Space,
  Typography,
  Spin,
  message,
  Row,
  Col,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  TruckOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { shippingMethodsAPI } from '@/lib/api';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface ShippingMethodForm {
  code: string;
  name: string;
  description?: string;
  price: number;
  freeShippingThreshold?: number;
  estimatedDays?: number;
  estimatedDaysMax?: number;
  isActive: boolean;
}

export default function ShippingMethodFormAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      fetchMethod();
    }
  }, [id]);

  const fetchMethod = async () => {
    try {
      setLoading(true);
      const data = await shippingMethodsAPI.getById(id!);
      form.setFieldsValue({
        code: data.code || '',
        name: data.name || '',
        description: data.description || '',
        price: data.price ? Number(data.price) : undefined,
        freeShippingThreshold: data.freeShippingThreshold ? Number(data.freeShippingThreshold) : undefined,
        estimatedDays: data.estimatedDays ? Number(data.estimatedDays) : undefined,
        estimatedDaysMax: data.estimatedDaysMax ? Number(data.estimatedDaysMax) : undefined,
        isActive: data.isActive ?? true,
      });
    } catch (error: any) {
      console.error('Error fetching shipping method:', error);
      message.error(error.message || 'Không thể tải thông tin phương thức vận chuyển');
      navigate('/shipping');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: ShippingMethodForm) => {
    try {
      setSaving(true);
      const payload = {
        code: values.code.toLowerCase().trim().replace(/\s+/g, '-'),
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
        price: Number(values.price),
        freeShippingThreshold: values.freeShippingThreshold ? Number(values.freeShippingThreshold) : undefined,
        estimatedDays: values.estimatedDays ? parseInt(String(values.estimatedDays), 10) : undefined,
        estimatedDaysMax: values.estimatedDaysMax ? parseInt(String(values.estimatedDaysMax), 10) : undefined,
        isActive: values.isActive,
      };

      if (isEditing) {
        await shippingMethodsAPI.update(id!, payload);
        message.success('Đã cập nhật phương thức vận chuyển');
      } else {
        await shippingMethodsAPI.create(payload);
        message.success('Đã tạo phương thức vận chuyển mới');
      }
      navigate('/shipping');
    } catch (error: any) {
      console.error('Error saving shipping method:', error);
      message.error(error.message || 'Không thể lưu phương thức vận chuyển');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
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
          onClick={() => navigate('/shipping')}
        />
        <div>
          <Title level={3} style={{ margin: 0, marginBottom: 4 }}>
            {isEditing ? 'Chỉnh sửa phương thức' : 'Thêm phương thức vận chuyển'}
          </Title>
          <Text type="secondary">
            {isEditing ? 'Cập nhật thông tin phương thức vận chuyển' : 'Tạo phương thức vận chuyển mới'}
          </Text>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ isActive: true }}
        autoComplete="off"
      >
        {/* Basic Info */}
        <Card 
          title={
            <Space>
              <TruckOutlined />
              <span>Thông tin cơ bản</span>
            </Space>
          }
          style={{ marginBottom: 24 }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Mã phương thức"
                name="code"
                rules={[{ required: true, message: 'Vui lòng nhập mã phương thức' }]}
                tooltip="Mã định danh phương thức (chữ thường, không dấu)"
              >
                <Input 
                  placeholder="VD: standard, express"
                  style={{ fontFamily: 'monospace' }}
                  onChange={(e) => {
                    const value = e.target.value.toLowerCase();
                    form.setFieldValue('code', value);
                  }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Tên hiển thị"
                name="name"
                rules={[{ required: true, message: 'Vui lòng nhập tên phương thức' }]}
              >
                <Input placeholder="VD: Giao hàng tiêu chuẩn" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            label="Mô tả"
            name="description"
          >
            <TextArea
              placeholder="VD: Giao hàng trong 3-5 ngày làm việc"
              rows={3}
              showCount
              maxLength={500}
            />
          </Form.Item>

          <Form.Item
            label="Trạng thái"
            name="isActive"
            valuePropName="checked"
          >
            <Switch checkedChildren="Kích hoạt" unCheckedChildren="Tắt" />
          </Form.Item>
        </Card>

        {/* Pricing */}
        <Card 
          title={
            <Space>
              <DollarOutlined />
              <span>Giá cước</span>
            </Space>
          }
          extra={<Text type="secondary">Thiết lập phí vận chuyển</Text>}
          style={{ marginBottom: 24 }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Phí vận chuyển (VNĐ)"
                name="price"
                rules={[
                  { required: true, message: 'Vui lòng nhập phí vận chuyển' },
                  { type: 'number', min: 0, message: 'Phí vận chuyển phải >= 0' }
                ]}
              >
                <InputNumber
                  placeholder="30000"
                  style={{ width: '100%' }}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => value!.replace(/,/g, '') as any}
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Miễn phí khi đơn từ (VNĐ)"
                name="freeShippingThreshold"
                rules={[
                  { type: 'number', min: 0, message: 'Giá trị phải >= 0' }
                ]}
              >
                <InputNumber
                  placeholder="500000"
                  style={{ width: '100%' }}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => value!.replace(/,/g, '') as any}
                  min={0}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Thời gian giao tối thiểu (ngày)"
                name="estimatedDays"
              >
                <InputNumber placeholder="VD: 3" min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Thời gian giao tối đa (ngày)"
                name="estimatedDaysMax"
              >
                <InputNumber placeholder="VD: 5" min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <Button onClick={() => navigate('/shipping')}>
            Hủy
          </Button>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={saving}
            icon={<SaveOutlined />}
          >
            {isEditing ? 'Cập nhật' : 'Tạo phương thức'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
