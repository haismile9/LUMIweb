import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { pagesAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function PageEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    handle: '',
    body: '',
    bodySummary: '',
    status: 'DRAFT',
    seoTitle: '',
    seoDescription: '',
  });

  useEffect(() => {
    fetchPage();
  }, [id]);

  const fetchPage = async () => {
    try {
      setLoading(true);
      const page = await pagesAPI.getById(id!);
      setFormData({
        title: page.title,
        handle: page.handle,
        body: page.body,
        bodySummary: page.bodySummary || '',
        status: page.status,
        seoTitle: page.seoTitle || '',
        seoDescription: page.seoDescription || '',
      });
    } catch (error: any) {
      console.error('Error fetching page:', error);
      toast.error(error.message || 'Không thể tải trang');
      navigate('/cms');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await pagesAPI.update(id!, formData);
      toast.success('Đã cập nhật trang');
      navigate('/cms');
    } catch (error: any) {
      console.error('Error updating page:', error);
      toast.error(error.message || 'Không thể cập nhật trang');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Bạn có chắc muốn xóa trang này?')) return;

    try {
      await pagesAPI.delete(id!);
      toast.success('Đã xóa trang');
      navigate('/cms');
    } catch (error: any) {
      console.error('Error deleting page:', error);
      toast.error(error.message || 'Không thể xóa trang');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate('/cms')} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Quay lại
        </Button>
        <h1 className="text-2xl font-bold">Chỉnh sửa trang</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Nội dung</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Tiêu đề *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="Về chúng tôi"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="handle">URL Handle *</Label>
                  <Input
                    id="handle"
                    value={formData.handle}
                    onChange={(e) =>
                      setFormData({ ...formData, handle: e.target.value })
                    }
                    placeholder="about-us"
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    URL: /pages/{formData.handle || 'handle'}
                  </p>
                </div>

                <div>
                  <Label htmlFor="bodySummary">Mô tả ngắn</Label>
                  <Textarea
                    id="bodySummary"
                    value={formData.bodySummary}
                    onChange={(e) =>
                      setFormData({ ...formData, bodySummary: e.target.value })
                    }
                    placeholder="Mô tả ngắn gọn về trang..."
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="body">Nội dung trang *</Label>
                  <Textarea
                    id="body"
                    value={formData.body}
                    onChange={(e) =>
                      setFormData({ ...formData, body: e.target.value })
                    }
                    placeholder="Nhập nội dung trang (hỗ trợ HTML)..."
                    rows={15}
                    required
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Hỗ trợ HTML. Sử dụng các thẻ như &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;img&gt;...
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="seoTitle">SEO Title</Label>
                  <Input
                    id="seoTitle"
                    value={formData.seoTitle}
                    onChange={(e) =>
                      setFormData({ ...formData, seoTitle: e.target.value })
                    }
                    placeholder="Tiêu đề hiển thị trên Google"
                  />
                </div>

                <div>
                  <Label htmlFor="seoDescription">SEO Description</Label>
                  <Textarea
                    id="seoDescription"
                    value={formData.seoDescription}
                    onChange={(e) =>
                      setFormData({ ...formData, seoDescription: e.target.value })
                    }
                    placeholder="Mô tả hiển thị trên Google"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Trạng thái</CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <Label htmlFor="status">Trạng thái xuất bản</Label>
                  <select
                    id="status"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="DRAFT">Nháp</option>
                    <option value="PUBLISHED">Công khai</option>
                    <option value="ARCHIVED">Lưu trữ</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2">
              <Button type="submit" disabled={saving} className="w-full">
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/cms')}
                className="w-full"
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                className="w-full"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Xóa trang
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
