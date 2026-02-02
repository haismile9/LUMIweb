import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, Eye, EyeOff, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { collectionsAPI } from '@/lib/api';
import { toast } from 'sonner';

export default function CollectionsList() {
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCollections();
  }, []);

  const fetchCollections = async () => {
    try {
      setLoading(true);
      const data = await collectionsAPI.getAll({});
      console.log('Collections data:', data);
      setCollections(data.collections || data.data || []);
    } catch (error: any) {
      console.error('Error fetching collections:', error);
      toast.error('Không thể tải bộ sưu tập');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Xóa bộ sưu tập này? Sản phẩm sẽ không bị xóa.')) return;
    try {
      await collectionsAPI.delete(id.toString());
      toast.success('Đã xóa bộ sưu tập');
      fetchCollections();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const filteredCollections = collections.filter((col) =>
    (col.title || col.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Bộ sưu tập</h1>
          <p className="text-gray-600">Quản lý các bộ sưu tập sản phẩm</p>
        </div>
        <Link to="/collections/create">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Tạo bộ sưu tập
          </Button>
        </Link>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <Input
            placeholder="Tìm kiếm bộ sưu tập..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-center py-12">Đang tải...</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Danh sách bộ sưu tập ({filteredCollections.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCollections.map((collection) => (
                  <TableRow key={collection.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{collection.title || collection.name}</span>
                        {collection.isFeatured && (
                          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                        {collection.handle || collection.slug}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {collection._count?.products || 0} sản phẩm
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {collection.isVisible ? (
                          <Badge className="bg-green-100 text-green-800">
                            <Eye className="mr-1 h-3 w-3" />
                            Hiển thị
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <EyeOff className="mr-1 h-3 w-3" />
                            Ẩn
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link to={`/collections/edit/${collection.id}`}>
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(collection.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
