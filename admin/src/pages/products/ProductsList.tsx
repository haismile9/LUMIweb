import { useEffect, useState } from 'react';
import { VariantsManager } from './VariantsManager';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Tabs } from 'antd';
import { Table, Input, Dropdown, Tag, Image } from 'antd';
import type { TableColumnsType, TableProps } from 'antd';
import {
  Plus, Search,
  MoreVertical, Package
} from 'lucide-react';
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  RedoOutlined,
  FileImageOutlined
} from '@ant-design/icons';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DeleteConfirmDialog } from '../../components/DeleteConfirmDialog';
import type { MenuProps } from 'antd';
import { productsAPI } from '@/lib/api';

interface Product {
  id: string;
  title: string;
  handle: string;
  status: string;
  featuredImage?: { url: string };
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
  };
  variants: any[];
  createdAt: string;
}

export default function ProductsListAnt() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ active: 0, draft: 0, archived: 0 });
  const [dialog, setDialog] = useState<{
    type: 'delete' | 'archive' | 'restore' | null;
    productId: string;
    productTitle?: string;
  }>({ type: null, productId: '' });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const limit = 20;

  useEffect(() => {
    fetchProducts();
  }, [page, search, statusFilter]);

  const fetchProducts = async () => {
    setLoading(true);

    try {
      const data = await productsAPI.getAll({
        page,
        limit,
        ...(search && { search }),
        ...(statusFilter !== 'ALL' && { status: statusFilter }),
      });

      setProducts(data.data || []);
      setTotal(data.pagination?.total || 0);

      if (data.counts) {
        setCounts(data.counts);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = (id: string) => {
    setDialog({ type: 'archive', productId: id });
  };

  const confirmArchive = async () => {
    setIsArchiving(true);
    try {
      await productsAPI.delete(dialog.productId);
      toast.success('Lưu trữ sản phẩm thành công');
      setDialog({ type: null, productId: '' });
      fetchProducts();
    } catch (error) {
      console.error('Error archiving product:', error);
      toast.error('Có lỗi xảy ra khi lưu trữ sản phẩm');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRestore = (id: string) => {
    setDialog({ type: 'restore', productId: id });
  };

  const confirmRestore = async () => {
    setIsRestoring(true);
    try {
      await productsAPI.restore(dialog.productId);
      toast.success('Khôi phục sản phẩm thành công');
      setDialog({ type: null, productId: '' });
      fetchProducts();
    } catch (error) {
      console.error('Error restoring product:', error);
      toast.error('Có lỗi xảy ra khi khôi phục sản phẩm');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleHardDelete = (id: string, title: string) => {
    setDialog({ type: 'delete', productId: id, productTitle: title });
  };

  const confirmHardDelete = async () => {
    setIsDeleting(true);
    try {
      await productsAPI.hardDelete(dialog.productId);
      toast.success('Xóa vĩnh viễn sản phẩm thành công');
      setDialog({ type: null, productId: '', productTitle: '' });
      fetchProducts();
    } catch (error: any) {
      console.error('Error hard deleting product:', error);
      toast.error(error.message || 'Không thể xóa sản phẩm');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatPrice = (amount: string, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency,
    }).format(Number(amount));
  };

  const getActionMenuItems = (record: Product): MenuProps['items'] => {
    const items: MenuProps['items'] = [
      {
        key: 'view',
        icon: <EyeOutlined />,
        label: 'Xem trên web',
        onClick: () => window.open(`http://localhost:3000/product/${record.handle}`, '_blank'),
      },
      {
        key: 'edit',
        icon: <EditOutlined />,
        label: 'Chỉnh sửa',
        onClick: () => navigate(`/products/${record.id}/edit`),
      },
    ];

    if (record.status === 'ARCHIVED') {
      items.push(
        {
          type: 'divider',
        },
        {
          key: 'restore',
          icon: <RedoOutlined />,
          label: 'Khôi phục',
          onClick: () => handleRestore(record.id),
        },
        {
          key: 'delete',
          icon: <DeleteOutlined />,
          label: 'Xóa vĩnh viễn',
          danger: true,
          onClick: () => handleHardDelete(record.id, record.title),
        }
      );
    } else {
      items.push(
        {
          type: 'divider',
        },
        {
          key: 'archive',
          icon: <DeleteOutlined />,
          label: 'Lưu trữ',
          danger: true,
          onClick: () => handleArchive(record.id),
        }
      );
    }

    return items;
  };

  const columns: TableColumnsType<Product> = [
    {
      title: 'Sản phẩm',
      dataIndex: 'title',
      key: 'title',
      fixed: 'left',
      width: 300,
      render: (text, record) => (
        <div className="flex items-center gap-3">
          {record.featuredImage?.url ? (
            <Image
              src={record.featuredImage.url}
              alt={record.title}
              width={48}
              height={48}
              className="rounded object-cover"
              preview={{
                mask: <div className="flex items-center gap-2"><EyeOutlined /> Xem</div>,
              }}
            />
          ) : (
            <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
              <FileImageOutlined className="text-gray-400" />
            </div>
          )}
          <div>
            <div className="font-medium">{text}</div>
            <div className="text-sm text-gray-500">{record.handle}</div>
          </div>
        </div>
      ),
      sorter: (a, b) => a.title.localeCompare(b.title),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => {
        const statusConfig = {
          ACTIVE: { color: 'green', text: 'Hoạt động' },
          DRAFT: { color: 'default', text: 'Nháp' },
          ARCHIVED: { color: 'red', text: 'Đã lưu trữ' },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || { color: 'default', text: status };
        return <Tag color={config.color}>{config.text}</Tag>;
      },
      filters: [
        { text: 'Hoạt động', value: 'ACTIVE' },
        { text: 'Nháp', value: 'DRAFT' },
        { text: 'Đã lưu trữ', value: 'ARCHIVED' },
      ],
      onFilter: (value, record) => record.status === value,
    },
    {
      title: 'Giá',
      dataIndex: 'priceRange',
      key: 'price',
      width: 150,
      render: (priceRange) =>
        priceRange?.minVariantPrice
          ? formatPrice(priceRange.minVariantPrice.amount, priceRange.minVariantPrice.currencyCode)
          : 'Liên hệ',
      sorter: (a, b) => {
        const priceA = Number(a.priceRange?.minVariantPrice?.amount || 0);
        const priceB = Number(b.priceRange?.minVariantPrice?.amount || 0);
        return priceA - priceB;
      },
    },
    {
      title: 'Tồn kho',
      dataIndex: 'variants',
      key: 'inventory',
      width: 100,
      render: (variants: any[]) => {
        const total = variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        return (
          <span className={total === 0 ? 'text-red-600' : ''}>
            {total}
          </span>
        );
      },
      sorter: (a, b) => {
        const totalA = a.variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        const totalB = b.variants?.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0) || 0;
        return totalA - totalB;
      },
    },
    {
      title: 'Biến thể',
      dataIndex: 'variants',
      key: 'variantsCount',
      width: 100,
      render: (variants: any[]) => (
        <Tag color="blue">{variants?.length || 0} biến thể</Tag>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 120,
      render: (date) => new Date(date).toLocaleDateString('vi-VN'),
      sorter: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    },
    {
      title: 'Thao tác',
      key: 'action',
      fixed: 'right',
      width: 80,
      render: (_, record) => (
        <Dropdown menu={{ items: getActionMenuItems(record) }} trigger={['click']}>
          <button className="text-gray-600 hover:text-gray-700">
            <MoreVertical className="h-4 w-4" />
          </button>
        </Dropdown>
      ),
    },
  ];

  const handleTableChange: TableProps<Product>['onChange'] = (pagination) => {
    if (pagination && pagination.current) {
      setPage(pagination.current);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quản lý sản phẩm</h1>
          <p className="text-gray-600 mt-1">Quản lý toàn bộ sản phẩm trong hệ thống</p>
        </div>
        <Link to="/products/new">
          <Button type="primary" icon={<Plus className="h-4 w-4" />}>
            Thêm sản phẩm
          </Button>
        </Link>
      </div>

      {/* Status Tabs */}
      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between gap-4">
            <Tabs
              activeKey={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
              items={[
                {
                  key: 'ACTIVE',
                  label: `Hoạt động${counts.active > 0 ? ` (${counts.active})` : ''}`,
                },
                {
                  key: 'DRAFT',
                  label: `Nháp${counts.draft > 0 ? ` (${counts.draft})` : ''}`,
                },
                {
                  key: 'ARCHIVED',
                  label: `Đã lưu trữ${counts.archived > 0 ? ` (${counts.archived})` : ''}`,
                },
              ]}
            />

            <Input
              placeholder="Tìm kiếm sản phẩm..."
              prefix={<Search className="h-4 w-4 text-gray-400" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ width: 300 }}
              allowClear
            />
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={products}
          rowKey="id"
          loading={loading}
          onChange={handleTableChange}
          expandable={{
            expandedRowRender: (record) => (
              <VariantsManager
                product={record}
                onUpdate={fetchProducts}
              />
            ),
            rowExpandable: (record) => record.variants !== undefined,
          }}
          pagination={{
            current: page,
            pageSize: limit,
            total: total,
            showSizeChanger: false,
            showTotal: (total) => `Tổng ${total} sản phẩm`,
            placement: ['bottomCenter'],
          }}
          scroll={{ x: 1200 }}
          locale={{
            emptyText: (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium">Không có sản phẩm nào</p>
                <p className="text-sm text-gray-600 mt-2">
                  Bắt đầu bằng cách thêm sản phẩm đầu tiên
                </p>
              </div>
            ),
          }}
        />
      </div>

      {/* Dialogs */}
      <DeleteConfirmDialog
        open={dialog.type === 'delete'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmHardDelete}
        productTitle={dialog.productTitle || ''}
        isLoading={isDeleting}
      />

      <ConfirmDialog
        open={dialog.type === 'archive'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmArchive}
        title="Lưu trữ sản phẩm?"
        description="Sản phẩm sẽ không còn hiển thị trên trang web. Bạn có thể khôi phục lại sau."
        confirmText="Lưu trữ"
        isLoading={isArchiving}
      />

      <ConfirmDialog
        open={dialog.type === 'restore'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmRestore}
        title="Khôi phục sản phẩm?"
        description="Sản phẩm sẽ được chuyển về trạng thái Hoạt động và hiển thị trở lại trên trang web."
        confirmText="Khôi phục"
        isLoading={isRestoring}
      />
    </div>
  );
}
