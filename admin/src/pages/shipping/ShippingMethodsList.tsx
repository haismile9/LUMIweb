import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, Truck, DollarSign, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { shippingMethodsAPI } from '@/lib/api';
import { toast } from 'sonner';

interface ShippingMethod {
  id: string;
  code: string;
  name: string;
  description?: string;
  basePrice: string;
  freeShippingThreshold?: string;
  estimatedDays?: string;
  isActive: boolean;
  createdAt: string;
}

export default function ShippingMethodsList() {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const response = await shippingMethodsAPI.getAll();
      setMethods(response.data || []);
    } catch (error: any) {
      console.error('Error fetching shipping methods:', error);
      toast.error(error.message || 'Không thể tải danh sách phương thức vận chuyển');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn xóa phương thức "${name}"?`)) return;

    try {
      await shippingMethodsAPI.delete(id);
      toast.success('Đã xóa phương thức vận chuyển');
      fetchMethods();
    } catch (error: any) {
      console.error('Error deleting shipping method:', error);
      toast.error(error.message || 'Không thể xóa phương thức vận chuyển');
    }
  };

  const formatPrice = (amount: string | number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Phương thức vận chuyển</h1>
          <p className="text-gray-600">Quản lý các phương thức giao hàng</p>
        </div>
        <Link to="/shipping/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Thêm phương thức
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Truck className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Tổng phương thức</p>
                <p className="text-2xl font-bold">{methods.length}</p>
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
                  {methods.filter(m => m.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <XCircle className="h-5 w-5 text-gray-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Đã tắt</p>
                <p className="text-2xl font-bold">
                  {methods.filter(m => !m.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Shipping Methods List */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách phương thức vận chuyển</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Đang tải...</p>
            </div>
          ) : methods.length === 0 ? (
            <div className="text-center py-8">
              <Truck className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Chưa có phương thức vận chuyển nào</p>
              <Link to="/shipping/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm phương thức đầu tiên
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4">
              {methods.map((method) => (
                <div
                  key={method.id}
                  className={`border rounded-lg p-4 ${
                    method.isActive ? 'bg-white' : 'bg-gray-50 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-lg ${
                        method.isActive ? 'bg-blue-100' : 'bg-gray-200'
                      }`}>
                        <Truck className={`h-6 w-6 ${
                          method.isActive ? 'text-blue-600' : 'text-gray-500'
                        }`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg">{method.name}</h3>
                          <Badge variant={method.isActive ? 'default' : 'secondary'}>
                            {method.isActive ? 'Hoạt động' : 'Đã tắt'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500 font-mono">{method.code}</p>
                        {method.description && (
                          <p className="text-sm text-gray-600 mt-1">{method.description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-3">
                          <div className="flex items-center gap-1 text-sm">
                            <DollarSign className="h-4 w-4 text-green-500" />
                            <span className="font-medium">{formatPrice(method.basePrice)}</span>
                          </div>
                          {method.estimatedDays && (
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Clock className="h-4 w-4" />
                              <span>{method.estimatedDays}</span>
                            </div>
                          )}
                          {method.freeShippingThreshold && (
                            <div className="text-sm text-green-600">
                              🎁 Free ship từ {formatPrice(method.freeShippingThreshold)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/shipping/${method.id}/edit`}>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(method.id, method.name)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
