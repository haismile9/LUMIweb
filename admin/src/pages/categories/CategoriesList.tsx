import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, GripVertical, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { categoriesAPI } from '@/lib/api';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  isVisible: boolean;
  position: number;
  parentId?: string;
  
  children?: Category[];
  _count?: {
    products: number;
    children: number;
  };
}

export default function CategoriesList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await categoriesAPI.getAll({ includeHidden: true });
      setCategories(response.data || []);
    } catch (error: any) {
      console.error('Error fetching categories:', error);
      toast.error(error.message || 'Không thể tải danh mục');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleDelete = async (id: string, hasProducts: boolean) => {
    if (hasProducts) {
      toast.error('Không thể xóa danh mục có sản phẩm. Vui lòng chuyển sản phẩm sang danh mục khác trước.');
      return;
    }

    if (!confirm('Bạn có chắc muốn xóa danh mục này?')) return;

    try {
      await categoriesAPI.delete(id);
      toast.success('Đã xóa danh mục');
      fetchCategories();
    } catch (error: any) {
      console.error('Error deleting category:', error);
      toast.error(error.message || 'Không thể xóa danh mục');
    }
  };

  const renderCategory = (category: Category, level: number = 0) => (
    <div key={category.id}>
      <div
        className="flex items-center gap-4 p-4 border-b hover:bg-gray-50"
        style={{ paddingLeft: `${level * 2 + 1}rem` }}
      >
        <GripVertical className="h-5 w-5 text-gray-400 cursor-move" />
        
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-medium">{category.name}</h3>
            {!category.isVisible && (
              <Badge variant="outline" className="text-xs">
                <EyeOff className="h-3 w-3 mr-1" />
                Ẩn
              </Badge>
            )}
            {category._count && category._count.products > 0 && (
              <Badge variant="secondary" className="text-xs">
                {category._count.products} sản phẩm
              </Badge>
            )}
            {category._count && category._count.children > 0 && (
              <Badge variant="secondary" className="text-xs">
                {category._count.children} danh mục con
              </Badge>
            )}
          </div>
          <p className="text-sm text-gray-500">/{category.slug}</p>
          {category.description && (
            <p className="text-sm text-gray-600 mt-1 line-clamp-1">
              {category.description}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Link to={`/categories/${category.id}/edit`}>
            <Button variant="outline" size="sm">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDelete(category.id, (category._count?.products || 0) > 0)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      </div>

      {category.children && category.children.length > 0 && (
        <div>
          {category.children.map((child) => renderCategory(child, level + 1))}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Danh mục sản phẩm</h1>
          <p className="text-gray-600">Quản lý danh mục và phân loại sản phẩm</p>
        </div>
        <Link to="/categories/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Tạo danh mục
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12">Đang tải...</div>
      ) : categories.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Chưa có danh mục nào</p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden bg-white">
          {categories.map((category) => renderCategory(category))}
        </div>
      )}

      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Gợi ý:</strong> Kéo thả để sắp xếp lại danh mục. Danh mục con sẽ thụt vào bên phải.
        </p>
      </div>
    </div>
  );
}
