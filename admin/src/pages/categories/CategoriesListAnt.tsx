import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tree, Badge as AntBadge, Space, Tooltip } from 'antd';
import type { TreeDataNode, TreeProps } from 'antd';
import { Plus, Edit, Trash2 } from 'lucide-react';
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

export default function CategoriesListAnt() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await categoriesAPI.getAll({ includeHidden: true });
      setCategories(response.data || []);
      
      // Auto-expand all categories
      const allKeys = getAllKeys(response.data || []);
      setExpandedKeys(allKeys);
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

  const getAllKeys = (cats: Category[]): string[] => {
    const keys: string[] = [];
    const traverse = (items: Category[]) => {
      items.forEach(item => {
        keys.push(item.id);
        if (item.children && item.children.length > 0) {
          traverse(item.children);
        }
      });
    };
    traverse(cats);
    return keys;
  };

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



  const convertToTreeData = (cats: Category[]): TreeDataNode[] => {
    return cats.map(category => {
      const node: TreeDataNode = {
        key: category.id,
        title: (
          <div className="flex items-center justify-between w-full pr-4 py-1">
            <div className="flex items-center gap-2 flex-1">
              <span className="font-medium">{category.name}</span>
              {!category.isVisible && (
                <AntBadge status="default" text="Ẩn" />
              )}
              {category._count && category._count.products > 0 && (
                <AntBadge 
                  count={category._count.products} 
                  style={{ backgroundColor: '#52c41a' }}
                  showZero
                  overflowCount={999}
                  title={`${category._count.products} sản phẩm`}
                />
              )}
              {category._count && category._count.children > 0 && (
                <AntBadge 
                  count={`${category._count.children} con`} 
                  style={{ backgroundColor: '#1890ff' }}
                  title={`${category._count.children} danh mục con`}
                />
              )}
            </div>
            
            <Space>
              <Tooltip title="Chỉnh sửa">
                <Link to={`/categories/${category.id}/edit`}>
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0">
                    <Edit className="h-3 w-3" />
                  </Button>
                </Link>
              </Tooltip>
              <Tooltip title="Xóa">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => handleDelete(category.id, (category._count?.products || 0) > 0)}
                >
                  <Trash2 className="h-3 w-3 text-red-600" />
                </Button>
              </Tooltip>
            </Space>
          </div>
        ),
        children: category.children && category.children.length > 0 
          ? convertToTreeData(category.children) 
          : undefined,
      };
      return node;
    });
  };

  const onDrop: TreeProps['onDrop'] = async (info) => {
    const dropKey = info.node.key;
    const dragKey = info.dragNode.key;
    const dropPos = info.node.pos.split('-');
    const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]);

    console.log('Drag:', dragKey, 'Drop:', dropKey, 'Position:', dropPosition);
    
    // TODO: Implement API call to update category positions
    toast.info('Drag & drop sẽ được cập nhật khi có API hỗ trợ');
    
    // For now, just refetch to reset the order
    // await fetchCategories();
  };

  const treeData = convertToTreeData(categories);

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
        <div className="bg-white border rounded-lg p-4">
          <Tree
            className="draggable-tree"
            treeData={treeData}
            expandedKeys={expandedKeys}
            onExpand={setExpandedKeys}
            draggable
            blockNode
            onDrop={onDrop}
            showLine={{ showLeafIcon: false }}
            style={{ fontSize: '14px' }}
          />
        </div>
      )}

      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Gợi ý:</strong> Kéo thả để sắp xếp lại danh mục. Danh mục con sẽ thụt vào bên phải.
        </p>
      </div>

      <style>{`
        .draggable-tree .ant-tree-node-content-wrapper {
          width: 100%;
        }
        .draggable-tree .ant-tree-title {
          width: 100%;
        }
        .draggable-tree .ant-tree-treenode {
          padding: 4px 0;
        }
      `}</style>
    </div>
  );
}
