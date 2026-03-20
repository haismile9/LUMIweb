import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Input, Switch, Spin } from 'antd';
import { shippingMethodsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';

const { TextArea } = Input;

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
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button icon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/shipping')} />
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
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Thông tin cơ bản</h3>
            <p className="text-sm text-gray-600">Nhập thông tin phương thức vận chuyển</p>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="code" className="text-sm font-medium">Mã phương thức *</label>
                <Input
                  id="code"
                  placeholder="VD: standard, express"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toLowerCase() })}
                  className="font-mono"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Tên hiển thị *</label>
                <Input
                  id="name"
                  placeholder="VD: Giao hàng tiêu chuẩn"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Mô tả</label>
              <TextArea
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
                onChange={(checked) => setForm({ ...form, isActive: checked })}
              />
              <label htmlFor="isActive" className="text-sm">Kích hoạt phương thức này</label>
            </div>
          </div>
        </Card>

        {/* Pricing */}
        <Card>
          <div className="mb-4">
            <h3 className="text-lg font-semibold">Giá cước</h3>
            <p className="text-sm text-gray-600">Thiết lập phí vận chuyển</p>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="basePrice" className="text-sm font-medium">Phí vận chuyển (VNĐ) *</label>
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
                <label htmlFor="freeShippingThreshold" className="text-sm font-medium">Miễn phí khi đơn từ (VNĐ)</label>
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
              <label htmlFor="estimatedDays" className="text-sm font-medium">Thời gian giao dự kiến</label>
              <Input
                id="estimatedDays"
                placeholder="VD: 3-5 ngày làm việc"
                value={form.estimatedDays}
                onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })}
              />
            </div>
          </div>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button htmlType="button" onClick={() => navigate('/shipping')}>
            Hủy
          </Button>
          <Button type="primary" htmlType="submit" disabled={saving}>
            {saving ? (
              <>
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
