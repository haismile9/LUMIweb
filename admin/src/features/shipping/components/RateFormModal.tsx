import { useEffect } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Switch,
  Row,
  Col,
  Divider,
  Typography,
} from 'antd';
import {
  useCreateRateMutation,
  useUpdateRateMutation,
} from '../hooks/useShippingZones';
import type { ShippingZoneRate, CreateRateDto } from '../types';

const { Text } = Typography;

interface RateFormModalProps {
  open: boolean;
  zoneId: string;
  zoneName: string;
  rate?: ShippingZoneRate | null; // null = create mode
  onClose: () => void;
}

const formatVND = (value?: number | string) => {
  if (!value && value !== 0) return '';
  return `${Number(value).toLocaleString('vi-VN')}`;
};

export default function RateFormModal({
  open,
  zoneId,
  zoneName,
  rate,
  onClose,
}: RateFormModalProps) {
  const [form] = Form.useForm<CreateRateDto>();
  const isEditing = !!rate;

  const createMutation = useCreateRateMutation(zoneId, onClose);
  const updateMutation = useUpdateRateMutation(zoneId, onClose);
  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      if (rate) {
        form.setFieldsValue({
          name: rate.name,
          price: Number(rate.price),
          freeShippingThreshold: rate.freeShippingThreshold
            ? Number(rate.freeShippingThreshold)
            : undefined,
          minWeight: rate.minWeight ? Number(rate.minWeight) : undefined,
          maxWeight: rate.maxWeight ? Number(rate.maxWeight) : undefined,
          estimatedDays: rate.estimatedDays ?? undefined,
          estimatedDaysMax: rate.estimatedDaysMax ?? undefined,
          isActive: rate.isActive,
          position: rate.position,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true, position: 0 });
      }
    }
  }, [open, rate, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (isEditing) {
        updateMutation.mutate({ rateId: rate.id, dto: values });
      } else {
        createMutation.mutate(values);
      }
    } catch {
      // validation errors handled by antd
    }
  };

  return (
    <Modal
      open={open}
      title={
        <span>
          {isEditing ? 'Chỉnh sửa mức phí' : 'Thêm mức phí'}
          {' — '}
          <Text type="secondary" style={{ fontWeight: 400 }}>{zoneName}</Text>
        </span>
      }
      onCancel={onClose}
      onOk={handleOk}
      okText={isEditing ? 'Lưu thay đổi' : 'Thêm mức phí'}
      cancelText="Hủy"
      confirmLoading={isPending}
      width={560}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="Tên mức phí"
          rules={[{ required: true, message: 'Vui lòng nhập tên mức phí' }]}
        >
          <Input placeholder="VD: Giao hàng tiêu chuẩn, Giao nhanh 2h..." />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="price"
              label="Phí vận chuyển (₫)"
              rules={[{ required: true, message: 'Vui lòng nhập phí vận chuyển' }]}
            >
              <InputNumber
                min={0}
                step={1000}
                style={{ width: '100%' }}
                placeholder="25,000"
                formatter={formatVND}
                parser={(value) => Number(value?.replace(/[^\d]/g, '') || 0)}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="freeShippingThreshold"
              label="Miễn phí ship khi đơn ≥ (₫)"
              tooltip="Để trống nếu không áp dụng"
            >
              <InputNumber
                min={0}
                step={10000}
                style={{ width: '100%' }}
                placeholder="500,000 (tùy chọn)"
                formatter={formatVND}
                parser={(value) => Number(value?.replace(/[^\d]/g, '') || 0)}
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '8px 0 16px' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>Thời gian giao hàng</Text>
        </Divider>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="estimatedDays" label="Từ (ngày)">
              <InputNumber min={1} max={30} style={{ width: '100%' }} placeholder="1" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="estimatedDaysMax" label="Đến (ngày)">
              <InputNumber min={1} max={30} style={{ width: '100%' }} placeholder="3" />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '8px 0 16px' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>Điều kiện khối lượng (tùy chọn)</Text>
        </Divider>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="minWeight" label="Khối lượng tối thiểu (kg)">
              <InputNumber min={0} step={0.1} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="maxWeight" label="Khối lượng tối đa (kg)">
              <InputNumber min={0} step={0.1} style={{ width: '100%' }} placeholder="5" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="position" label="Thứ tự hiển thị">
              <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
              <Switch checkedChildren="Hoạt động" unCheckedChildren="Tắt" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
