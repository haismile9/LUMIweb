import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Card, 
  Button, 
  Badge, 
  Input, 
  Select, 
  Steps, 
  Descriptions, 
  Table, 
  Form, 
  Space, 
  Tag, 
  Image, 
  Spin, 
  message,
  Row,
  Col,
  Typography,
  Divider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { 
  ArrowLeftOutlined, 
  InboxOutlined, 
  UserOutlined, 
  EnvironmentOutlined, 
  CreditCardOutlined,
  CarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  PrinterOutlined,
  TagOutlined,
  ExportOutlined,
  TruckOutlined,
  EditOutlined
} from '@ant-design/icons';
import { ordersAPI } from '@/lib/api';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface OrderItem {
  id: string;
  product: { title: string; images: any[] };
  variant: { title: string; price: string };
  quantity: number;
  price: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: string;
  shippingFee: string;
  tax: string;
  discount: string;
  total: string;
  user: { name: string; email: string } | null;
  shippingAddress: any;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  couponCode?: string;
  shippingMethodName?: string;
  trackingNumber?: string;
  trackingCompany?: string;
  trackingUrl?: string;
}

const statusOptions = [
  { value: 'PENDING', label: 'Chờ xác nhận', color: 'orange' },
  { value: 'CONFIRMED', label: 'Đã xác nhận', color: 'blue' },
  { value: 'PROCESSING', label: 'Đang xử lý', color: 'cyan' },
  { value: 'SHIPPED', label: 'Đang giao', color: 'purple' },
  { value: 'DELIVERED', label: 'Đã giao', color: 'green' },
  { value: 'CANCELLED', label: 'Đã hủy', color: 'red' },
];

const paymentStatusOptions = [
  { value: 'PENDING', label: 'Chờ thanh toán', color: 'orange' },
  { value: 'PAID', label: 'Đã thanh toán', color: 'green' },
  { value: 'FAILED', label: 'Thất bại', color: 'red' },
];

const paymentMethods = {
  cod: '💵 Thanh toán khi nhận hàng',
  COD: '💵 Thanh toán khi nhận hàng',
  vnpay: '🏦 VNPay',
  momo: '📱 MoMo',
  bank: '🏦 Chuyển khoản',
};

export default function OrderDetailAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Tracking state
  const [trackingForm] = Form.useForm();
  const [updatingTracking, setUpdatingTracking] = useState(false);

  const statusTimeline = [
    { status: 'PENDING', title: 'Chờ xác nhận', icon: <ClockCircleOutlined /> },
    { status: 'CONFIRMED', title: 'Đã xác nhận', icon: <CheckCircleOutlined /> },
    { status: 'PROCESSING', title: 'Đang xử lý', icon: <InboxOutlined /> },
    { status: 'SHIPPED', title: 'Đang giao', icon: <CarOutlined /> },
    { status: 'DELIVERED', title: 'Đã giao', icon: <CheckCircleOutlined /> },
  ];

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [id]);

  // Sync tracking state with order data
  useEffect(() => {
    if (order) {
      trackingForm.setFieldsValue({
        trackingNumber: order.trackingNumber || '',
        trackingCompany: order.trackingCompany || '',
        trackingUrl: order.trackingUrl || '',
      });
    }
  }, [order, trackingForm]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const data = await ordersAPI.getById(id!);
      setOrder(data);
    } catch (error: any) {
      console.error('Error fetching order:', error);
      message.error(error.message || 'Không thể tải đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (newStatus: string) => {
    if (!order) return;

    try {
      setUpdating(true);
      await ordersAPI.updateStatus(order.id, newStatus);
      message.success('Cập nhật trạng thái đơn hàng thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating status:', error);
      message.error(error.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setUpdating(false);
    }
  };

  const updatePaymentStatus = async (newStatus: string) => {
    if (!order) return;

    try {
      setUpdating(true);
      await ordersAPI.updatePaymentStatus(order.id, newStatus);
      message.success('Cập nhật trạng thái thanh toán thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating payment status:', error);
      message.error(error.message || 'Lỗi khi cập nhật thanh toán');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateTracking = async (values: any) => {
    if (!order) return;

    try {
      setUpdatingTracking(true);
      await ordersAPI.updateTracking(order.id, {
        trackingNumber: values.trackingNumber || undefined,
        trackingCompany: values.trackingCompany || undefined,
        trackingUrl: values.trackingUrl || undefined,
      });
      message.success('Cập nhật thông tin vận chuyển thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating tracking:', error);
      message.error(error.message || 'Lỗi khi cập nhật thông tin vận chuyển');
    } finally {
      setUpdatingTracking(false);
    }
  };

  const getStatusStep = (status: string) => {
    return statusTimeline.findIndex(s => s.status === status);
  };

  const formatPrice = (amount: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  // Table columns for order items
  const orderItemColumns: ColumnsType<OrderItem> = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_, item) => (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Image
            width={50}
            height={50}
            src={item.product.images?.[0]?.url}
            alt={item.product.title}
            style={{ borderRadius: 8 }}
            fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMIAAADDCAYAAADQvc6UAAABRWlDQ1BJQ0MgUHJvZmlsZQAAKJFjYGASSSwoyGFhYGDIzSspCnJ3UoiIjFJgf8LAwSDCIMogwMCcmFxc4BgQ4ANUwgCjUcG3awyMIPqyLsis7PPOq3QdDFcvjV3jOD1boQVTPQrgSkktTgbSf4A4LbmgqISBgTEFyFYuLykAsTuAbJEioKOA7DkgdjqEvQHEToKwj4DVhAQ5A9k3gGyB5IxEoBmML4BsnSQk8XQkNtReEOBxcfXxUQg1Mjc0dyHgXNJBSWpFCYh2zi+oLMpMzyhRcASGUqqCZ16yno6CkYGRAQMDKMwhqj/fAIcloxgHQqxAjIHBEugw5sUIsSQpBobtQPdLciLEVJYzMPBHMDBsayhILEqEO4DxG0txmrERhM29nYGBddr//5/DGRjYNRkY/l7////39v///y4Dmn+LgeHANwDrkl1AuO+pmgAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAwqADAAQAAAABAAAAwwAAAAD9b/HnAAAHlklEQVR4Ae3dP3Ik1RkG8O+L4A9koCAAAAIACAABIGBAygEBBAABLIKhAQAgAAAgAAAgAAAgAAAgAAAgAAAgggTfzONkgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgAAAgKMThQGAsAAAAASUVORK5CYII="
          />
          <div>
            <div style={{ fontWeight: 500, marginBottom: 4 }}>{item.product.title}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              SKU: {item.variant.title}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: ['variant', 'price'],
      render: (price) => formatPrice(price),
      width: 120,
    },
    {
      title: 'Số lượng',
      dataIndex: 'quantity',
      width: 80,
      align: 'center',
    },
    {
      title: 'Thành tiền',
      dataIndex: 'price',
      render: (price) => <Text strong>{formatPrice(price)}</Text>,
      width: 120,
      align: 'right',
    },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <Title level={4}>Không tìm thấy đơn hàng</Title>
        <Button type="primary" onClick={() => navigate('/orders')}>
          Quay lại danh sách
        </Button>
      </div>
    );
  }

  const currentStep = getStatusStep(order.status);
  const statusOption = statusOptions.find(s => s.value === order.status);

  return (
    <div style={{ padding: '0 0 32px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/orders')} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <Title level={3} style={{ margin: 0 }}>
                Đơn hàng #{order.orderNumber}
              </Title>
              <Badge 
                color={statusOption?.color} 
                text={statusOption?.label}
              />
            </div>
            <Text type="secondary">
              Ngày đặt: {new Date(order.createdAt).toLocaleDateString('vi-VN', { 
                day: '2-digit', 
                month: '2-digit', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </div>
        </div>
        <Space>
          <Button icon={<PrinterOutlined />}>In hóa đơn</Button>
          <Button type="primary" icon={<EditOutlined />} loading={updating}>
            Cập nhật
          </Button>
        </Space>
      </div>

      <Row gutter={[24, 24]}>
        {/* Left Column */}
        <Col xs={24} lg={16}>
          {/* Order Items */}
          <Card 
            title={
              <Space>
                <InboxOutlined />
                <span>Danh sách sản phẩm</span>
                <Badge count={order.items.length} style={{ backgroundColor: '#f0f0f0', color: '#999' }} />
              </Space>
            }
            style={{ marginBottom: 24 }}
          >
            <Table
              columns={orderItemColumns}
              dataSource={order.items}
              rowKey="id"
              pagination={false}
              size="small"
              style={{ marginBottom: 24 }}
            />

            <Divider />
            
            {/* Order Summary */}
            <Row justify="end">
              <Col xs={24} sm={16} md={12}>
                <div style={{ textAlign: 'right', fontSize: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text type="secondary">Tạm tính:</Text>
                    <Text>{formatPrice(order.subtotal)}</Text>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text type="secondary">Phí vận chuyển:</Text>
                    <Text>{formatPrice(order.shippingFee)}</Text>
                  </div>
                  {Number(order.tax) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text type="secondary">Thuế (VAT 10%):</Text>
                      <Text>{formatPrice(order.tax)}</Text>
                    </div>
                  )}
                  {Number(order.discount) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text type="secondary">Giảm giá:</Text>
                      <Text style={{ color: '#52c41a' }}>-{formatPrice(order.discount)}</Text>
                    </div>
                  )}
                  <Divider style={{ margin: '12px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
                    <Text strong>Tổng thanh toán:</Text>
                    <Text strong style={{ color: '#1677ff', fontSize: 18 }}>
                      {formatPrice(order.total)}
                    </Text>
                  </div>
                </div>
              </Col>
            </Row>
          </Card>

          {/* Customer & Shipping Info */}
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} md={12}>
              <Card 
                title={<><UserOutlined /> Khách hàng</>} 
                size="small"
              >
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="Họ tên">
                    {order.user ? order.user.name : 'Khách vãng lai'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Email">
                    {order.user?.email || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Số điện thoại">
                    {order.shippingAddress?.phone || '-'}
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            </Col>
            <Col xs={24} md={12}>
              <Card 
                title={<><EnvironmentOutlined /> Địa chỉ giao hàng</>} 
                size="small"
              >
                {order.shippingAddress ? (
                  <div style={{ fontSize: 14, lineHeight: '1.6' }}>
                    <div style={{ fontWeight: 500, marginBottom: 4 }}>
                      {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                    </div>
                    <div style={{ color: '#666', marginBottom: 2 }}>
                      {order.shippingAddress.address1}
                      {order.shippingAddress.address2 && `, ${order.shippingAddress.address2}`}
                    </div>
                    <div style={{ color: '#666' }}>
                      {order.shippingAddress.ward}, {order.shippingAddress.district}
                    </div>
                    <div style={{ color: '#666' }}>
                      {order.shippingAddress.city} {order.shippingAddress.zip}
                    </div>
                    <div style={{ color: '#666' }}>
                      {order.shippingAddress.country}
                    </div>
                  </div>
                ) : (
                  <Text type="secondary">Chưa có thông tin</Text>
                )}
              </Card>
            </Col>
          </Row>

          {/* Internal Notes */}
          <Card title="Ghi chú nội bộ" size="small">
            <TextArea
              placeholder="Nhập ghi chú cho nhân viên và quản lý..."
              rows={3}
              style={{ marginBottom: 12 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                Ghi chú này chỉ dành cho nội bộ, không hiển thị với khách hàng
              </Text>
              <Button size="small">Lưu ghi chú</Button>
            </div>
          </Card>
        </Col>

        {/* Right Column */}
        <Col xs={24} lg={8}>
          {/* Order Status Timeline */}
          <Card title="Trạng thái đơn hàng" style={{ marginBottom: 24 }}>
            {order.status === 'CANCELLED' ? (
              <div style={{ 
                padding: 16, 
                backgroundColor: '#fff2f0', 
                border: '1px solid #ffccc7', 
                borderRadius: 6,
                textAlign: 'center'
              }}>
                <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 24, marginBottom: 8 }} />
                <div style={{ fontWeight: 500, color: '#a8071a' }}>Đơn hàng đã hủy</div>
              </div>
            ) : (
              <div style={{ marginBottom: 24 }}>
                <Steps
                  current={currentStep}
                  direction="vertical"
                  size="small"
                  items={statusTimeline.map((step, index) => ({
                    title: step.title,
                    icon: step.icon,
                    description: index === currentStep ? 
                      new Date(order.updatedAt).toLocaleDateString('vi-VN') : 
                      undefined,
                  }))}
                />
              </div>
            )}

            <Select
              value={order.status}
              onChange={updateOrderStatus}
              loading={updating}
              style={{ width: '100%' }}
              options={statusOptions.map(option => ({
                value: option.value,
                label: option.label,
              }))}
            />
          </Card>

          {/* Payment Info */}
          <Card 
            title={<><CreditCardOutlined /> Thanh toán</>} 
            style={{ marginBottom: 24 }}
          >
            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Phương thức">
                {paymentMethods[order.paymentMethod as keyof typeof paymentMethods] || order.paymentMethod}
              </Descriptions.Item>
              <Descriptions.Item label="Tổng thanh toán">
                <Text strong style={{ color: '#1677ff', fontSize: 16 }}>
                  {formatPrice(order.total)}
                </Text>
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginBottom: 8 }}>
              <Text type="secondary" style={{ fontSize: 13 }}>Trạng thái thanh toán</Text>
            </div>
            <Select
              value={order.paymentStatus}
              onChange={updatePaymentStatus}
              loading={updating}
              style={{ width: '100%' }}
              options={paymentStatusOptions.map(option => ({
                value: option.value,
                label: (
                  <Space>
                    <Badge color={option.color} />
                    {option.label}
                  </Space>
                ),
              }))}
            />
          </Card>

          {/* Shipping & Coupon Info */}
          <Card 
            title={<><TagOutlined /> Vận chuyển & Giảm giá</>} 
            style={{ marginBottom: 24 }}
          >
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Phương thức vận chuyển">
                {order.shippingMethodName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Phí vận chuyển">
                {formatPrice(order.shippingFee)}
              </Descriptions.Item>
              {order.couponCode && (
                <Descriptions.Item label="Mã giảm giá">
                  <Tag color="blue">🎟️ {order.couponCode}</Tag>
                </Descriptions.Item>
              )}
              {Number(order.discount) > 0 && (
                <Descriptions.Item label="Số tiền giảm">
                  <Text style={{ color: '#52c41a' }}>-{formatPrice(order.discount)}</Text>
                </Descriptions.Item>
              )}
            </Descriptions>
          </Card>

          {/* Tracking Info */}
          <Card 
            title={<><TruckOutlined /> Thông tin vận chuyển</>}
          >
            <Form
              form={trackingForm}
              layout="vertical"
              onFinish={handleUpdateTracking}
              size="small"
            >
              <Form.Item
                label="Đơn vị vận chuyển"
                name="trackingCompany"
              >
                <Input placeholder="VD: Giao Hàng Nhanh, GHTK..." />
              </Form.Item>
              
              <Form.Item
                label="Mã vận đơn"
                name="trackingNumber"
              >
                <Input placeholder="VD: GHN123456789" />
              </Form.Item>
              
              <Form.Item
                label="Link theo dõi"
                name="trackingUrl"
              >
                <Input placeholder="https://tracking.ghn.vn/..." />
              </Form.Item>

              {order.trackingUrl && (
                <div style={{ marginBottom: 16 }}>
                  <Button 
                    type="link" 
                    size="small"
                    icon={<ExportOutlined />}
                    href={order.trackingUrl}
                    target="_blank"
                    style={{ padding: 0, height: 'auto' }}
                  >
                    Xem tracking
                  </Button>
                </div>
              )}

              <Button 
                type="primary"
                htmlType="submit"
                loading={updatingTracking}
                block
                size="small"
              >
                {updatingTracking ? 'Đang cập nhật...' : 'Cập nhật tracking'}
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
}