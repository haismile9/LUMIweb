import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ordersAPI } from '@/lib/api';
import { 
  ArrowLeft, 
  Loader2, 
  Package, 
  User, 
  MapPin, 
  CreditCard,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  Printer,
  Tag,
  ExternalLink
} from 'lucide-react';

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
  { value: 'PENDING', label: 'Chờ xác nhận' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'PROCESSING', label: 'Đang xử lý' },
  { value: 'SHIPPED', label: 'Đang giao' },
  { value: 'DELIVERED', label: 'Đã giao' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const paymentStatusOptions = [
  { value: 'PENDING', label: 'Chờ thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'FAILED', label: 'Thất bại' },
];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [internalNote, setInternalNote] = useState('');

  // Tracking state
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingCompany, setTrackingCompany] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [updatingTracking, setUpdatingTracking] = useState(false);

  const statusTimeline = [
    { status: 'PENDING', label: 'Chờ xác nhận', icon: Clock },
    { status: 'CONFIRMED', label: 'Đã xác nhận', icon: CheckCircle2 },
    { status: 'PROCESSING', label: 'Đang xử lý', icon: Package },
    { status: 'SHIPPED', label: 'Đang giao', icon: Truck },
    { status: 'DELIVERED', label: 'Đã giao', icon: CheckCircle2 },
  ];

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [id]);

  // Sync tracking state with order data
  useEffect(() => {
    if (order) {
      setTrackingNumber(order.trackingNumber || '');
      setTrackingCompany(order.trackingCompany || '');
      setTrackingUrl(order.trackingUrl || '');
    }
  }, [order]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const data = await ordersAPI.getById(id!);
      setOrder(data);
    } catch (error: any) {
      console.error('Error fetching order:', error);
      alert(error.message || 'Không thể tải đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (newStatus: string) => {
    if (!order) return;

    try {
      setUpdating(true);
      await ordersAPI.updateStatus(order.id, newStatus);
      alert('Cập nhật trạng thái đơn hàng thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating status:', error);
      alert(error.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setUpdating(false);
    }
  };

  const updatePaymentStatus = async (newStatus: string) => {
    if (!order) return;

    try {
      setUpdating(true);
      await ordersAPI.updatePaymentStatus(order.id, newStatus);
      alert('Cập nhật trạng thái thanh toán thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating payment status:', error);
      alert(error.message || 'Lỗi khi cập nhật thanh toán');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateTracking = async () => {
    if (!order) return;

    try {
      setUpdatingTracking(true);
      await ordersAPI.updateTracking(order.id, {
        trackingNumber: trackingNumber || undefined,
        trackingCompany: trackingCompany || undefined,
        trackingUrl: trackingUrl || undefined,
      });
      alert('Cập nhật thông tin vận chuyển thành công!');
      fetchOrder();
    } catch (error: any) {
      console.error('Error updating tracking:', error);
      alert(error.message || 'Lỗi khi cập nhật thông tin vận chuyển');
    } finally {
      setUpdatingTracking(false);
    }
  };

  const getStatusColor = (status: string): 'default' | 'destructive' | 'outline' | 'secondary' | null | undefined => {
    const colors: { [key: string]: 'default' | 'destructive' | 'outline' | 'secondary' } = {
      PENDING: 'secondary',
      CONFIRMED: 'default',
      PROCESSING: 'default',
      SHIPPED: 'default',
      DELIVERED: 'default',
      CANCELLED: 'destructive',
      PAID: 'default',
      FAILED: 'destructive',
    };
    return colors[status] || 'secondary';
  };

  const getStatusIndex = (status: string) => {
    return statusTimeline.findIndex(s => s.status === status);
  };

  const formatPrice = (amount: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-gray-600">Đang tải đơn hàng...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-lg font-medium">Không tìm thấy đơn hàng</p>
        <Button onClick={() => navigate('/orders')} className="mt-4">
          Quay lại danh sách
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate('/orders')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">Đơn hàng #{order.orderNumber}</h1>
              <Badge variant={getStatusColor(order.status)}>
                {statusOptions.find(s => s.value === order.status)?.label}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Ngày đặt: {new Date(order.createdAt).toLocaleDateString('vi-VN', { 
                day: '2-digit', 
                month: '2-digit', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Printer className="h-4 w-4 mr-2" />
            In hóa đơn
          </Button>
          <Button size="sm" disabled={updating}>
            {updating ? 'Đang cập nhật...' : 'Cập nhật trạng thái'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content - Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Danh sách sản phẩm
                </CardTitle>
                <span className="text-sm text-gray-600">{order.items.length} sản phẩm</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="divide-y">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-4 py-4 first:pt-0">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      {item.product.images?.[0] && (
                        <img
                          src={item.product.images[0].url}
                          alt={item.product.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm">{item.product.title}</h4>
                      <p className="text-sm text-gray-600 mt-0.5">
                        SKU: {item.variant.title}
                      </p>
                      <p className="text-sm text-gray-600">
                        {formatPrice(item.variant.price)} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatPrice(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <div className="mt-6 pt-6 border-t space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tạm tính:</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phí vận chuyển:</span>
                  <span>{formatPrice(order.shippingFee)}</span>
                </div>
                {Number(order.tax) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Thuế (VAT 10%):</span>
                    <span>{formatPrice(order.tax)}</span>
                  </div>
                )}
                {Number(order.discount) > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Giảm giá:</span>
                    <span>-{formatPrice(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-3 border-t">
                  <span>Tổng thanh toán:</span>
                  <span className="text-blue-600">{formatPrice(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer & Shipping Info */}
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Khách hàng
                </CardTitle>
              </CardHeader>
              <CardContent>
                {order.user ? (
                  <div className="space-y-2">
                    <div>
                      <p className="font-medium">{order.user.name}</p>
                      <p className="text-sm text-gray-600">{order.user.email}</p>
                    </div>
                    {order.shippingAddress?.phone && (
                      <div className="pt-2 border-t">
                        <p className="text-sm text-gray-600">SĐT</p>
                        <p className="text-sm font-medium">{order.shippingAddress.phone}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">Khách vãng lai</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Địa chỉ giao hàng
                </CardTitle>
              </CardHeader>
              <CardContent>
                {order.shippingAddress ? (
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">
                      {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                    </p>
                    <p className="text-gray-600">
                      {order.shippingAddress.address1}
                      {order.shippingAddress.address2 && `, ${order.shippingAddress.address2}`}
                    </p>
                    <p className="text-gray-600">
                      {order.shippingAddress.ward}, {order.shippingAddress.district}
                    </p>
                    <p className="text-gray-600">
                      {order.shippingAddress.city} {order.shippingAddress.zip}
                    </p>
                    <p className="text-gray-600">{order.shippingAddress.country}</p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">Chưa có thông tin</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Internal Notes */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Ghi chú nội bộ</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Nhập ghi chú cho nhân viên và quản lý..."
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                rows={3}
                className="resize-none"
              />
              <div className="flex justify-between items-center mt-2">
                <p className="text-xs text-gray-500">
                  Ghi chú này chỉ dành cho nội bộ, không hiển thị với khách hàng
                </p>
                <Button size="sm" variant="outline">Lưu ghi chú</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Right Column */}
        <div className="space-y-6">
          {/* Order Status Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Trạng thái đơn hàng</CardTitle>
            </CardHeader>
            <CardContent>
              {order.status === 'CANCELLED' ? (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-red-900">Đơn hàng đã hủy</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {statusTimeline.map((step, index) => {
                    const currentIndex = getStatusIndex(order.status);
                    const isCompleted = index <= currentIndex;
                    const isCurrent = index === currentIndex;
                    const Icon = step.icon;

                    return (
                      <div key={step.status} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div 
                            className={`
                              w-8 h-8 rounded-full flex items-center justify-center
                              ${isCompleted ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}
                              ${isCurrent ? 'ring-2 ring-green-600 ring-offset-2' : ''}
                            `}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          {index < statusTimeline.length - 1 && (
                            <div 
                              className={`w-0.5 h-12 ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`}
                            />
                          )}
                        </div>
                        <div className="flex-1 pt-0.5">
                          <p className={`text-sm font-medium ${isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>
                            {step.label}
                          </p>
                          {isCurrent && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              {new Date(order.updatedAt).toLocaleDateString('vi-VN')}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-6 pt-4 border-t">
                <Select
                  value={order.status}
                  onValueChange={updateOrderStatus}
                  disabled={updating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Payment Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Thanh toán
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Phương thức</p>
                <p className="font-medium text-sm">
                  {order.paymentMethod === 'cod' || order.paymentMethod === 'COD' 
                    ? '💵 Thanh toán khi nhận hàng' 
                    : order.paymentMethod === 'vnpay' 
                    ? '🏦 VNPay'
                    : order.paymentMethod === 'momo'
                    ? '📱 MoMo'
                    : order.paymentMethod === 'bank'
                    ? '🏦 Chuyển khoản'
                    : order.paymentMethod}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">Trạng thái thanh toán</p>
                <Select
                  value={order.paymentStatus}
                  onValueChange={updatePaymentStatus}
                  disabled={updating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentStatusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="pt-3 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Tổng thanh toán:</span>
                  <span className="text-lg font-bold text-blue-600">{formatPrice(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping & Coupon Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Vận chuyển & Giảm giá
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.shippingMethodName && (
                <div>
                  <p className="text-sm text-gray-600">Phương thức vận chuyển</p>
                  <p className="font-medium text-sm">{order.shippingMethodName}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-600">Phí vận chuyển</p>
                <p className="font-medium text-sm">{formatPrice(order.shippingFee)}</p>
              </div>
              {order.couponCode && (
                <div>
                  <p className="text-sm text-gray-600">Mã giảm giá</p>
                  <Badge variant="outline" className="mt-1">
                    🎟️ {order.couponCode}
                  </Badge>
                </div>
              )}
              {Number(order.discount) > 0 && (
                <div>
                  <p className="text-sm text-gray-600">Số tiền giảm</p>
                  <p className="font-medium text-sm text-green-600">-{formatPrice(order.discount)}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tracking Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="h-4 w-4" />
                Thông tin vận chuyển
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="trackingCompany">Đơn vị vận chuyển</Label>
                <Input
                  id="trackingCompany"
                  placeholder="VD: Giao Hàng Nhanh, GHTK..."
                  value={trackingCompany}
                  onChange={(e) => setTrackingCompany(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trackingNumber">Mã vận đơn</Label>
                <Input
                  id="trackingNumber"
                  placeholder="VD: GHN123456789"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trackingUrl">Link theo dõi</Label>
                <Input
                  id="trackingUrl"
                  placeholder="https://tracking.ghn.vn/..."
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                />
              </div>
              {order.trackingUrl && (
                <a 
                  href={order.trackingUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  Xem tracking
                </a>
              )}
              <Button 
                onClick={handleUpdateTracking} 
                disabled={updatingTracking}
                className="w-full"
                size="sm"
              >
                {updatingTracking ? 'Đang cập nhật...' : 'Cập nhật tracking'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
