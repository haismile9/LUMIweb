import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, Tag, Calendar, Percent, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { couponsAPI } from '@/lib/api';
import { toast } from 'sonner';

interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: string;
  minOrderValue?: string;
  maxDiscountAmount?: string;
  usageLimit?: number;
  usageLimitPerUser?: number;
  usedCount: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
}

export default function CouponsList() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const response = await couponsAPI.getAll({ 
        search: searchQuery || undefined 
      });
      setCoupons(response.data || []);
    } catch (error: any) {
      console.error('Error fetching coupons:', error);
      toast.error(error.message || 'Không thể tải danh sách mã giảm giá');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCoupons();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleDelete = async (id: string, code: string) => {
    if (!confirm(`Bạn có chắc muốn xóa mã giảm giá "${code}"?`)) return;

    try {
      await couponsAPI.delete(id);
      toast.success('Đã xóa mã giảm giá');
      fetchCoupons();
    } catch (error: any) {
      console.error('Error deleting coupon:', error);
      toast.error(error.message || 'Không thể xóa mã giảm giá');
    }
  };

  const formatPrice = (amount: string | number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (!coupon.isActive) return { label: 'Tắt', variant: 'secondary' as const };
    
    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      return { label: 'Chưa bắt đầu', variant: 'outline' as const };
    }
    if (coupon.endDate && new Date(coupon.endDate) < now) {
      return { label: 'Hết hạn', variant: 'destructive' as const };
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return { label: 'Hết lượt', variant: 'destructive' as const };
    }
    return { label: 'Đang hoạt động', variant: 'default' as const };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mã giảm giá</h1>
          <p className="text-gray-600">Quản lý các mã giảm giá cho khách hàng</p>
        </div>
        <Link to="/coupons/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Thêm mã giảm giá
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Input
              placeholder="Tìm kiếm theo mã..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Tag className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Tổng mã</p>
                <p className="text-2xl font-bold">{coupons.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Đang hoạt động</p>
                <p className="text-2xl font-bold">
                  {coupons.filter(c => getCouponStatus(c).label === 'Đang hoạt động').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Percent className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Loại %</p>
                <p className="text-2xl font-bold">
                  {coupons.filter(c => c.discountType === 'PERCENTAGE').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <DollarSign className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Loại tiền</p>
                <p className="text-2xl font-bold">
                  {coupons.filter(c => c.discountType === 'FIXED_AMOUNT').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Coupons Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách mã giảm giá</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Đang tải...</p>
            </div>
          ) : coupons.length === 0 ? (
            <div className="text-center py-8">
              <Tag className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Chưa có mã giảm giá nào</p>
              <Link to="/coupons/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm mã giảm giá đầu tiên
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Mã</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Giảm giá</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Điều kiện</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Thời gian</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Đã dùng</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Trạng thái</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((coupon) => {
                    const status = getCouponStatus(coupon);
                    return (
                      <tr key={coupon.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-mono font-bold text-lg">{coupon.code}</p>
                            {coupon.description && (
                              <p className="text-sm text-gray-500 truncate max-w-[200px]">
                                {coupon.description}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {coupon.discountType === 'PERCENTAGE' ? (
                              <>
                                <Percent className="h-4 w-4 text-purple-500" />
                                <span className="font-semibold text-purple-600">
                                  {coupon.discountValue}%
                                </span>
                              </>
                            ) : (
                              <>
                                <DollarSign className="h-4 w-4 text-green-500" />
                                <span className="font-semibold text-green-600">
                                  {formatPrice(coupon.discountValue)}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm">
                            {coupon.minOrderValue && (
                              <p>Đơn tối thiểu: {formatPrice(coupon.minOrderValue)}</p>
                            )}
                            {coupon.maxDiscountAmount && coupon.discountType === 'PERCENTAGE' && (
                              <p>Giảm tối đa: {formatPrice(coupon.maxDiscountAmount)}</p>
                            )}
                            {!coupon.minOrderValue && !coupon.maxDiscountAmount && (
                              <span className="text-gray-400">-</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-gray-400" />
                              <span>
                                {formatDate(coupon.startDate)} - {formatDate(coupon.endDate)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-medium">
                            {coupon.usedCount}
                            {coupon.usageLimit && ` / ${coupon.usageLimit}`}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={status.variant}>
                            {status.label}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex justify-end gap-2">
                            <Link to={`/coupons/${coupon.id}/edit`}>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(coupon.id, coupon.code)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
