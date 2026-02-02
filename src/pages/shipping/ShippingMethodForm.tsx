import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { shippingMethodsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Loader2 } from 'lucide-react';

interface ShippingMethodForm {
  code: string;
  name: string;
  description: string;
  basePrice: string;
  freeShippingThreshold: string;
  estimatedDays: string;
  isActive: boolean;
}

export default function ShippingMethodForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ShippingMethodForm>({
    code: '',
    name: '',
    description: '',
    basePrice: '',
    freeShippingThreshold: '',
    estimatedDays: '',
    isActive: true,
  });

  useEffect(() => {
    if (id) {
      fetchMethod();
    }
  }, [id]);

  const fetchMethod = async () => {
    try {
      setLoading(true);
      const data = await shippingMethodsAPI.getById(id!);
      setForm({
        code: data.code || '',
        name: data.name || '',
        description: data.description || '',
        basePrice: data.basePrice?.toString() || '',
        freeShippingThreshold: data.freeShippingThreshold?.toString() || '',
        estimatedDays: data.estimatedDays || '',
        isActive: data.isActive ?? true,
      });
    } catch (error: any) {
      console.error('Error fetching shipping method:', error);
      toast.error(error.message || 'Không thể tải thông tin phương thức vận chuyển');
      navigate('/shipping');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!form.code.trim()) {
      toast.error('Vui lòng nhập mã phương thức');
      return;
    }
    if (!form.name.trim()) {
      toast.error('Vui lòng nhập tên phương thức');
      return;
    }
    if (!form.basePrice || parseFloat(form.basePrice) < 0) {
      toast.error('Vui lòng nhập phí vận chuyển hợp lệ');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        code: form.code.toLowerCase().trim().replace(/\s+/g, '-'),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        basePrice: parseFloat(form.basePrice),
        freeShippingThreshold: form.freeShippingThreshold ? parseFloat(form.freeShippingThreshold) : undefined,
        estimatedDays: form.estimatedDays.trim() || undefined,
        isActive: form.isActive,
      };

      if (isEditing) {
        await shippingMethodsAPI.update(id!, payload);
        toast.success('Đã cập nhật phương thức vận chuyển');
      } else {
        await shippingMethodsAPI.create(payload);
        toast.success('Đã tạo phương thức vận chuyển mới');
      }
      navigate('/shipping');
    } catch (error: any) {
      console.error('Error saving shipping method:', error);
      toast.error(error.message || 'Không thể lưu phương thức vận chuyển');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate('/shipping')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEditing ? 'Chỉnh sửa phương thức' : 'Thêm phương thức vận chuyển'}
          </h1>
          <p className="text-gray-600">
            {isEditing ? 'Cập nhật thông tin phương thức vận chuyển' : 'Tạo phương thức vận chuyển mới'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
            <CardDescription>Nhập thông tin phương thức vận chuyển</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Mã phương thức *</Label>
                <Input
                  id="code"
                  placeholder="VD: standard, express"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Tên hiển thị *</Label>
                <Input
                  id="name"
                  placeholder="VD: Giao hàng tiêu chuẩn"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                placeholder="VD: Giao hàng trong 3-5 ngày làm việc"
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
              <Label htmlFor="isActive">Kích hoạt phương thức này</Label>
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader>
            <CardTitle>Giá cước</CardTitle>
            <CardDescription>Thiết lập phí vận chuyển</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="basePrice">Phí vận chuyển (VNĐ) *</Label>
                <Input
                  id="basePrice"
                  type="number"
                  placeholder="30000"
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="freeShippingThreshold">Miễn phí khi đơn từ (VNĐ)</Label>
                <Input
                  id="freeShippingThreshold"
                  type="number"
                  placeholder="500000"
                  value={form.freeShippingThreshold}
                  onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })}
                  min="0"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimatedDays">Thời gian giao dự kiến</Label>
              <Input
                id="estimatedDays"
                placeholder="VD: 3-5 ngày làm việc"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate('/shipping')}>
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
              'Tạo phương thức'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
