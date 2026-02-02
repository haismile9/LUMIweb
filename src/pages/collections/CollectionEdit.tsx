import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { collectionsAPI, productsAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function CollectionEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [collection, setCollection] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    handle: '',
    description: '',
    isVisible: true,
    isFeatured: false,
  });
  const [products, setProducts] = useState<any[]>([]);
  const [availableProducts, setAvailableProducts] = useState<any[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCollection();
    fetchAvailableProducts();
  }, [id]);

  const fetchCollection = async () => {
    try {
      setLoading(true);
      const data = await collectionsAPI.getById(id!);
      setCollection(data.collection);
      setFormData({
        title: data.collection.title || data.collection.name,
        handle: data.collection.handle || data.collection.slug,
        description: data.collection.description || '',
        isVisible: data.collection.isVisible,
        isFeatured: data.collection.isFeatured,
      });
      setProducts(data.collection.products || []);
    } catch (error: any) {
      toast.error('Không thể tải bộ sưu tập');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableProducts = async () => {
    try {
      const data = await productsAPI.getAll({ limit: 100 });
      setAvailableProducts(data.products || []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await collectionsAPI.update(id!, formData);
      toast.success('Đã cập nhật');
      fetchCollection();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddProducts = async (productIds: number[]) => {
    try {
      await collectionsAPI.addProducts(id!, productIds.map(String));
      toast.success('Đã thêm sản phẩm');
      fetchCollection();
      setShowProductPicker(false);
      setSearchQuery('');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleRemoveProduct = async (productId: number) => {
    try {
      await collectionsAPI.removeProducts(id!, [productId.toString()]);
      toast.success('Đã xóa sản phẩm');
      fetchCollection();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Xóa bộ sưu tập này? Sản phẩm sẽ không bị xóa.')) return;
    try {
      await collectionsAPI.delete(id!);
      toast.success('Đã xóa');
      navigate('/collections');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const filteredAvailableProducts = availableProducts
    .filter((p) => !products.find((cp) => cp.id === p.id))
    .filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

  if (loading) return <div className="p-6">Đang tải...</div>;

  return (
    <div className="p-6">
      <Button variant="ghost" onClick={() => navigate('/collections')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Quay lại
      </Button>

      <h1 className="text-2xl font-bold mb-6">Chỉnh sửa bộ sưu tập</h1>

      <form onSubmit={handleUpdate}>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Thông tin cơ bản</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Tên bộ sưu tập *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="handle">Handle *</Label>
                  <Input
                    id="handle"
                    value={formData.handle}
                    onChange={(e) => setFormData({ ...formData, handle: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={5}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Sản phẩm ({products.length})</CardTitle>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowProductPicker(!showProductPicker)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Thêm sản phẩm
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {showProductPicker && (
                  <div className="mb-4 p-4 border rounded-lg bg-gray-50">
                    <Input
                      placeholder="Tìm kiếm sản phẩm..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="mb-3"
                    />
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {filteredAvailableProducts.map((product) => (
                        <div
                          key={product.id}
                          className="flex justify-between items-center p-2 hover:bg-gray-100 rounded cursor-pointer"
                          onClick={() => handleAddProducts([product.id])}
                        >
                          <div className="flex items-center gap-3">
                            {product.images?.[0] && (
                              <img
                                src={product.images[0].url}
                                alt={product.name}
                                className="w-12 h-12 object-cover rounded"
                              />
                            )}
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-sm text-gray-600">
                                {product.price?.toLocaleString()}đ
                              </p>
                            </div>
                          </div>
                          <Button type="button" size="sm" variant="outline">
                            Thêm
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="flex justify-between items-center p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        {product.images?.[0] && (
                          <img
                            src={product.images[0].url}
                            alt={product.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        )}
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-gray-600">
                            {product.price?.toLocaleString()}đ
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveProduct(product.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {products.length === 0 && (
                    <p className="text-center text-gray-500 py-8">Chưa có sản phẩm nào</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Trạng thái</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isVisible"
                    checked={formData.isVisible}
                    onChange={(e) => setFormData({ ...formData, isVisible: e.target.checked })}
                  />
                  <Label htmlFor="isVisible">Hiển thị</Label>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isFeatured"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                  />
                  <Label htmlFor="isFeatured">Nổi bật</Label>
                </div>
              </CardContent>
            </Card>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Cập nhật'}
            </Button>

            <Button
              type="button"
              variant="destructive"
              className="w-full"
              onClick={handleDelete}
            >
              Xóa bộ sưu tập
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
