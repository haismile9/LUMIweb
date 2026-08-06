import { useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Switch, Space, Typography } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import {
  useCreateZoneMutation,
  useUpdateZoneMutation,
} from '../hooks/useShippingZones';
import type { ShippingZone, CreateZoneDto } from '../types';

const { Text } = Typography;

interface ZoneFormModalProps {
  open: boolean;
  zone?: ShippingZone | null; // null = create mode
  onClose: () => void;
}

export default function ZoneFormModal({ open, zone, onClose }: ZoneFormModalProps) {
  const [form] = Form.useForm<CreateZoneDto>();
  const isEditing = !!zone;

  const createMutation = useCreateZoneMutation(onClose);
  const updateMutation = useUpdateZoneMutation(onClose);
  const isPending = createMutation.isPending || updateMutation.isPending;

  // Sync form khi mở modal edit
  useEffect(() => {
    if (open) {
      if (zone) {
        form.setFieldsValue({
          name: zone.name,
          description: zone.description ?? '',
          position: zone.position,
          isActive: zone.isActive,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true, position: 0 });
      }
    }
  }, [open, zone, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (isEditing) {
        updateMutation.mutate({ id: zone.id, dto: values });
      } else {
        createMutation.mutate(values);
      }
    } catch {
      // validation error — antd handles display
    }
  };

  return (
    <Modal
      open={open}
      title={isEditing ? 'Chỉnh sửa khu vực vận chuyển' : 'Tạo khu vực vận chuyển'}
      onCancel={onClose}
      onOk={handleOk}
      okText={isEditing ? 'Lưu thay đổi' : 'Tạo khu vực'}
      cancelText="Hủy"
      confirmLoading={isPending}
      width={520}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 16 }}
      >
        <Form.Item
          name="name"
          label="Tên khu vực"
          rules={[{ required: true, message: 'Vui lòng nhập tên khu vực' }]}
        >
          <Input placeholder="VD: Nội thành HCM, Hà Nội, Toàn quốc..." />
        </Form.Item>

        <Form.Item name="description" label="Mô tả (tùy chọn)">
          <Input.TextArea
            rows={2}
            placeholder="VD: Áp dụng cho các quận nội thành TP.HCM"
          />
        </Form.Item>

        <Form.Item
          name="position"
          label={
            <Space size={4}>
              <span>Thứ tự ưu tiên</span>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <InfoCircleOutlined /> Số nhỏ hơn = ưu tiên cao hơn khi tính phí
              </Text>
            </Space>
          }
          rules={[{ required: true, message: 'Vui lòng nhập thứ tự' }]}
        >
          <InputNumber min={0} max={9999} style={{ width: '100%' }} placeholder="0" />
        </Form.Item>

        <Form.Item
          name="isActive"
          label="Trạng thái"
          valuePropName="checked"
        >
          <Switch
            checkedChildren="Hoạt động"
            unCheckedChildren="Tắt"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
