import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Form, Input, InputNumber, Select, Switch, DatePicker, Spin } from 'antd';
import type { FormProps } from 'antd';
import { couponsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;
const { TextArea } = Input;

interface CouponFormValues {
  code: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  usageLimit?: number;
  usageLimitPerUser?: number;
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  isActive: boolean;
}

export default function CouponFormAnt() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form] = Form.useForm<CouponFormValues>();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');

  useEffect(() => {
    if (id) {
      fetchCoupon();
    }
  }, [id]);

  const fetchCoupon = async () => {
    try {
      setLoading(true);
      const data = await couponsAPI.getById(id!);
      
      const formValues: CouponFormValues = {
        code: data.code || '',
        description: data.description || undefined,
        discountType: data.discountType || 'PERCENTAGE',
        discountValue: data.discountValue || 0,
        minOrderValue: data.minOrderValue || undefined,
        maxDiscountAmount: data.maxDiscountAmount || undefined,
        usageLimit: data.usageLimit || undefined,
        usageLimitPerUser: data.usageLimitPerUser || undefined,
        dateRange: data.startDate && data.endDate 
          ? [dayjs(data.startDate), dayjs(data.endDate)]
          : undefined,
        isActive: data.isActive ?? true,
      };

      setDiscountType(formValues.discountType);
      form.setFieldsValue(formValues);
    } catch (error: any) {
      console.error('Error fetching coupon:', error);
      toast.error(error.message || 'Không thể tải thông tin mã giảm giá');
      navigate('/coupons');
    } finally {
      setLoading(false);
    }
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    form.setFieldsValue({ code });
  };

  const onFinish: FormProps<CouponFormValues>['onFinish'] = async (values) => {
    try {
      setSaving(true);
      const payload = {
        code: values.code.toUpperCase().trim(),
        description: values.description?.trim() || undefined,
        discountType: values.discountType,
        discountValue: values.discountValue,
        minOrderValue: values.minOrderValue || undefined,
        maxDiscountAmount: values.maxDiscountAmount || undefined,
        usageLimit: values.usageLimit || undefined,
        usageLimitPerUser: values.usageLimitPerUser || undefined,
        startDate: values.dateRange?.[0]?.toISOString() || undefined,
        endDate: values.dateRange?.[1]?.toISOString() || undefined,
        isActive: values.isActive,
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 p-6">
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

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          discountType: 'PERCENTAGE',
          isActive: true,
        }}
        autoComplete="off"
      >
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
            <CardDescription>Nhập mã và mô tả mã giảm giá</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Form.Item
              label="Mã giảm giá"
              name="code"
              rules={[
                { required: true, message: 'Vui lòng nhập mã giảm giá' },
                { min: 3, message: 'Mã phải có ít nhất 3 ký tự' },
                { pattern: /^[A-Z0-9]+$/, message: 'Chỉ được dùng chữ HOA và số' },
              ]}
            >
              <Input
                placeholder="VD: SUMMER2024"
                className="font-mono uppercase"
                addonAfter={
                  <button type="button" onClick={generateCode} className="text-blue-600 hover:text-blue-700">
                    Tạo mã
                  </button>
                }
                onChange={(e) => {
                  form.setFieldsValue({ code: e.target.value.toUpperCase() });
                }}
              />
            </Form.Item>

            <Form.Item
              label="Mô tả"
              name="description"
            >
              <TextArea
                placeholder="VD: Giảm giá mùa hè 2024"
                rows={2}
              />
            </Form.Item>

            <Form.Item
              label="Trạng thái"
              name="isActive"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </CardContent>
        </Card>

        {/* Discount Settings */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Cài đặt giảm giá</CardTitle>
            <CardDescription>Thiết lập loại và giá trị giảm giá</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                label="Loại giảm giá"
                name="discountType"
                rules={[{ required: true, message: 'Vui lòng chọn loại giảm giá' }]}
              >
                <Select
                  onChange={(value) => setDiscountType(value)}
                  options={[
                    { value: 'PERCENTAGE', label: 'Phần trăm (%)' },
                    { value: 'FIXED_AMOUNT', label: 'Số tiền cố định (VNĐ)' },
                  ]}
                />
              </Form.Item>

              <Form.Item
                label={`Giá trị giảm ${discountType === 'PERCENTAGE' ? '(%)' : '(VNĐ)'}`}
                name="discountValue"
                rules={[
                  { required: true, message: 'Vui lòng nhập giá trị giảm giá' },
                  {
                    validator: (_, value) => {
                      if (discountType === 'PERCENTAGE' && value > 100) {
                        return Promise.reject('Phần trăm không được vượt quá 100%');
                      }
                      if (value <= 0) {
                        return Promise.reject('Giá trị phải lớn hơn 0');
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  placeholder={discountType === 'PERCENTAGE' ? '10' : '50000'}
                  min={0}
                  max={discountType === 'PERCENTAGE' ? 100 : undefined}
                  className="w-full"
                  formatter={discountType === 'FIXED_AMOUNT' ? (value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : undefined}
                  parser={discountType === 'FIXED_AMOUNT' ? (value) => +(value!.replace(/,/g, '')) as any : undefined}
                />
              </Form.Item>

              <Form.Item
                label="Đơn hàng tối thiểu (VNĐ)"
                name="minOrderValue"
              >
                <InputNumber
                  placeholder="100000"
                  min={0}
                  className="w-full"
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => +(value!.replace(/,/g, '')) as any}
                />
              </Form.Item>

              {discountType === 'PERCENTAGE' && (
                <Form.Item
                  label="Giảm tối đa (VNĐ)"
                  name="maxDiscountAmount"
                >
                  <InputNumber
                    placeholder="100000"
                    min={0}
                    className="w-full"
                    formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    parser={(value) => +(value!.replace(/,/g, '')) as any}
                  />
                </Form.Item>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Usage Limits */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Giới hạn sử dụng</CardTitle>
            <CardDescription>Thiết lập số lần sử dụng và thời gian hiệu lực</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Form.Item
                label="Tổng số lần sử dụng"
                name="usageLimit"
                tooltip="Để trống nếu không giới hạn"
              >
                <InputNumber
                  placeholder="Không giới hạn"
                  min={0}
                  className="w-full"
                />
              </Form.Item>

              <Form.Item
                label="Số lần / khách hàng"
                name="usageLimitPerUser"
                tooltip="Số lần tối đa mỗi khách hàng có thể sử dụng"
              >
                <InputNumber
                  placeholder="Không giới hạn"
                  min={0}
                  className="w-full"
                />
              </Form.Item>
            </div>

            <Form.Item
              label="Thời gian hiệu lực"
              name="dateRange"
              rules={[
                {
                  validator: (_, value) => {
                    if (value && value[0] && value[1]) {
                      if (value[1].isBefore(value[0])) {
                        return Promise.reject('Ngày kết thúc phải sau ngày bắt đầu');
                      }
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <RangePicker
                className="w-full"
                format="DD/MM/YYYY"
                placeholder={['Ngày bắt đầu', 'Ngày kết thúc']}
                showTime={false}
              />
            </Form.Item>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4 mt-6">
          <Button type="button" variant="outline" onClick={() => navigate('/coupons')}>
            Hủy
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : isEditing ? 'Cập nhật' : 'Tạo mã giảm giá'}
          </Button>
        </div>
      </Form>
    </div>
  );
}
