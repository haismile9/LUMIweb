import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { couponsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Loader2 } from 'lucide-react';

interface CouponForm {
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: string;
  minOrderValue: string;
  maxDiscountAmount: string;
  usageLimit: string;
  usageLimitPerUser: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export default function CouponForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CouponForm>({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    minOrderValue: '',
    maxDiscountAmount: '',
    usageLimit: '',
    usageLimitPerUser: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });

  useEffect(() => {
    if (id) {
      fetchCoupon();
    }
  }, [id]);

  const fetchCoupon = async () => {
    try {
      setLoading(true);
      const data = await couponsAPI.getById(id!);
      setForm({
        code: data.code || '',
        description: data.description || '',
        discountType: data.discountType || 'PERCENTAGE',
        discountValue: data.discountValue?.toString() || '',
        minOrderValue: data.minOrderValue?.toString() || '',
        maxDiscountAmount: data.maxDiscountAmount?.toString() || '',
        usageLimit: data.usageLimit?.toString() || '',
        usageLimitPerUser: data.usageLimitPerUser?.toString() || '',
        startDate: data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : '',
        endDate: data.endDate ? new Date(data.endDate).toISOString().split('T')[0] : '',
        isActive: data.isActive ?? true,
      });
    } catch (error: any) {
      console.error('Error fetching coupon:', error);
      toast.error(error.message || 'Không thể tải thông tin mã giảm giá');
      navigate('/coupons');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!form.code.trim()) {
      toast.error('Vui lòng nhập mã giảm giá');
      return;
    }
    if (!form.discountValue || parseFloat(form.discountValue) <= 0) {
      toast.error('Vui lòng nhập giá trị giảm giá hợp lệ');
      return;
    }
    if (form.discountType === 'PERCENTAGE' && parseFloat(form.discountValue) > 100) {
      toast.error('Phần trăm giảm giá không được vượt quá 100%');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        code: form.code.toUpperCase().trim(),
        description: form.description.trim() || undefined,
        discountType: form.discountType,
        discountValue: parseFloat(form.discountValue),
        minOrderValue: form.minOrderValue ? parseFloat(form.minOrderValue) : undefined,
        maxDiscountAmount: form.maxDiscountAmount ? parseFloat(form.maxDiscountAmount) : undefined,
        usageLimit: form.usageLimit ? parseInt(form.usageLimit) : undefined,
        usageLimitPerUser: form.usageLimitPerUser ? parseInt(form.usageLimitPerUser) : undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        isActive: form.isActive,
      };

      if (isEditing) {
        await couponsAPI.update(id!, payload);
        toast.success('Đã cập nhật mã giảm giá');
      } else {
        await couponsAPI.create(payload);
        toast.success('Đã tạo mã giảm giá mới');
      }
      navigate('/coupons');
    } catch (error: any) {
      console.error('Error saving coupon:', error);
      toast.error(error.message || 'Không thể lưu mã giảm giá');
    } finally {
      setSaving(false);
    }
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setForm({ ...form, code });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate('/coupons')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEditing ? 'Chỉnh sửa mã giảm giá' : 'Thêm mã giảm giá'}
          </h1>
          <p className="text-gray-600">
            {isEditing ? 'Cập nhật thông tin mã giảm giá' : 'Tạo mã giảm giá mới cho khách hàng'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
            <CardDescription>Nhập mã và mô tả mã giảm giá</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code">Mã giảm giá *</Label>
              <div className="flex gap-2">
                <Input
                  id="code"
                  placeholder="VD: SUMMER2024"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="font-mono uppercase"
                />
                <Button type="button" variant="outline" onClick={generateCode}>
                  Tạo mã
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                placeholder="VD: Giảm giá mùa hè 2024"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="isActive"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
              />
              <Label htmlFor="isActive">Kích hoạt mã giảm giá</Label>
            </div>
          </CardContent>
        </Card>

        {/* Discount Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Cài đặt giảm giá</CardTitle>
            <CardDescription>Thiết lập loại và giá trị giảm giá</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Loại giảm giá *</Label>
                <Select
                  value={form.discountType}
                  onValueChange={(value: 'PERCENTAGE' | 'FIXED_AMOUNT') =>
                    setForm({ ...form, discountType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Phần trăm (%)</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Số tiền cố định (VNĐ)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="discountValue">
                  Giá trị giảm * {form.discountType === 'PERCENTAGE' ? '(%)' : '(VNĐ)'}
                </Label>
                <Input
                  id="discountValue"
                  type="number"
                  placeholder={form.discountType === 'PERCENTAGE' ? '10' : '50000'}
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  min="0"
                  max={form.discountType === 'PERCENTAGE' ? '100' : undefined}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minOrderValue">Đơn hàng tối thiểu (VNĐ)</Label>
                <Input
                  id="minOrderValue"
                  type="number"
                  placeholder="100000"
                  value={form.minOrderValue}
                  onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
                  min="0"
                />
              </div>

              {form.discountType === 'PERCENTAGE' && (
                <div className="space-y-2">
                  <Label htmlFor="maxDiscountAmount">Giảm tối đa (VNĐ)</Label>
                  <Input
                    id="maxDiscountAmount"
                    type="number"
                    placeholder="100000"
                    value={form.maxDiscountAmount}
                    onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                    min="0"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Usage Limits */}
        <Card>
          <CardHeader>
            <CardTitle>Giới hạn sử dụng</CardTitle>
            <CardDescription>Thiết lập số lần sử dụng và thời gian hiệu lực</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="usageLimit">Tổng số lần sử dụng</Label>
                <Input
                  id="usageLimit"
                  type="number"
                  placeholder="Không giới hạn"
                  value={form.usageLimit}
                  onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                  min="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="usageLimitPerUser">Số lần / khách hàng</Label>
                <Input
                  id="usageLimitPerUser"
                  type="number"
                  placeholder="Không giới hạn"
                  value={form.usageLimitPerUser}
                  onChange={(e) => setForm({ ...form, usageLimitPerUser: e.target.value })}
                  min="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Ngày bắt đầu</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endDate">Ngày kết thúc</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate('/coupons')}>
            Hủy
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Đang lưu...
              </>
            ) : isEditing ? (
              'Cập nhật'
            ) : (
              'Tạo mã giảm giá'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
