import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { collectionsAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function CollectionCreate() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    handle: '',
    description: '',
    isVisible: true,
    isFeatured: false,
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    const handle = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    setFormData({ ...formData, title, handle });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.handle) {
      toast.error('Vui lòng nhập tên và handle');
      return;
    }

    try {
      setLoading(true);
      await collectionsAPI.create(formData);
      toast.success('Đã tạo bộ sưu tập');
      navigate('/collections');
    } catch (error: any) {
      toast.error(error.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <Button variant="ghost" onClick={() => navigate('/collections')} className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Quay lại
      </Button>

      <h1 className="text-2xl font-bold mb-6">Tạo bộ sưu tập mới</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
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
                    onChange={handleNameChange}
                    placeholder="Ví dụ: Bộ sưu tập Mùa Hè"
                  />
                </div>

                <div>
                  <Label htmlFor="handle">Handle *</Label>
                  <Input
                    id="handle"
                    value={formData.handle}
                    onChange={(e) => setFormData({ ...formData, handle: e.target.value })}
                    placeholder="bo-suu-tap-mua-he"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    URL thân thiện: /collections/{formData.handle}
                  </p>
                </div>

                <div>
                  <Label htmlFor="description">Mô tả</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Mô tả ngắn về bộ sưu tập..."
                    rows={5}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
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

            <Button type="submit" className="w-full mt-6" disabled={loading}>
              {loading ? 'Đang tạo...' : 'Tạo bộ sưu tập'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
