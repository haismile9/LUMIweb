import { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { settingsAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function Settings() {
  const [settings, setSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await settingsAPI.getAll();
      setSettings(data.data || []);  // Use data.data (array) instead of data.settings (object)
    } catch (error: any) {
      toast.error('Không thể tải cài đặt');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (key: string, value: string) => {
    try {
      await settingsAPI.update(key, { value });
      toast.success('Đã cập nhật');
      setEditMode(null);
      fetchSettings();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDelete = async (key: string) => {
    if (!confirm('Xóa cài đặt này?')) return;
    try {
      await settingsAPI.delete(key);
      toast.success('Đã xóa');
      fetchSettings();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const startEdit = (setting: any) => {
    setEditMode(setting.key);
    setEditValue(setting.value);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Cài đặt hệ thống</h1>
          <p className="text-gray-600">Quản lý các cài đặt toàn cục</p>
        </div>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Thêm cài đặt
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-12">Đang tải...</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Danh sách cài đặt</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Giá trị</TableHead>
                  <TableHead>Kiểu</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settings.map((setting) => (
                  <TableRow key={setting.id}>
                    <TableCell>
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                        {setting.key}
                      </code>
                    </TableCell>
                    <TableCell>
                      {editMode === setting.key ? (
                        <div className="flex gap-2">
                          <Input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="max-w-xs"
                          />
                          <Button size="sm" onClick={() => handleUpdate(setting.key, editValue)}>
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditMode(null)}>
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <span className="font-medium">{setting.value}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {setting.type}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {setting.description || '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {editMode !== setting.key && (
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => startEdit(setting)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(setting.key)}>
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          <strong>Lưu ý:</strong> Các cài đặt hệ thống ảnh hưởng đến toàn bộ ứng dụng. Hãy cẩn thận khi chỉnh sửa.
        </p>
      </div>
    </div>
  );
}
