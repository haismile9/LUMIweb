import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { categoriesAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function CategoryEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    isVisible: true,
    seoTitle: '',
    seoDescription: '',
  });

  useEffect(() => {
    fetchCategory();
  }, [id]);

  const fetchCategory = async () => {
    try {
      const category = await categoriesAPI.getById(id!);
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        isVisible: category.isVisible,
        seoTitle: category.seo?.title || '',
        seoDescription: category.seo?.description || '',
      });
    } catch (error: any) {
      toast.error('Không thể tải danh mục');
      navigate('/categories');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await categoriesAPI.update(id!, formData);
      toast.success('Đã cập nhật danh mục');
      navigate('/categories');
    } catch (error: any) {
      toast.error(error.message || 'Không thể cập nhật');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa?')) return;
    try {
      await categoriesAPI.delete(id!);
      toast.success('Đã xóa danh mục');
      navigate('/categories');
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  if (loading) return <div className="p-6">Đang tải...</div>;

  return (
    <div className="p-6">
      <Button variant="outline" onClick={() => navigate('/categories')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />Quay lại
      </Button>
      <h1 className="text-2xl font-bold mb-6">Chỉnh sửa danh mục</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle>Thông tin</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Tên *</Label>
                  <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div>
                  <Label>Slug *</Label>
                  <Input value={formData.slug} onChange={(e) => setFormData({ ...formData, slug: e.target.value })} required />
                </div>
                <div>
                  <Label>Mô tả</Label>
                  <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={4} />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Cài đặt</CardTitle></CardHeader>
              <CardContent>
                <Label>Hiển thị</Label>
                <select value={formData.isVisible.toString()} onChange={(e) => setFormData({ ...formData, isVisible: e.target.value === 'true' })} className="w-full mt-1 px-3 py-2 border rounded-md">
                  <option value="true">Hiển thị</option>
                  <option value="false">Ẩn</option>
                </select>
              </CardContent>
            </Card>

            <Button type="submit" disabled={saving} className="w-full">
              <Save className="mr-2 h-4 w-4" />{saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/categories')} className="w-full">Hủy</Button>
            <Button type="button" variant="destructive" onClick={handleDelete} className="w-full">
              <Trash2 className="mr-2 h-4 w-4" />Xóa
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
