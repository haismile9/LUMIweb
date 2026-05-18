import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { ProductsFilter } from '../components/ProductsFilter';
import { ProductsTable } from '../components/ProductsTable';
import {
  useProductsQuery,
  useArchiveProduct,
  useRestoreProduct,
  useHardDeleteProduct
} from '../hooks/useProducts';

export default function ProductsListAnt() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{
    type: 'delete' | 'archive' | 'restore' | null;
    productId: string;
    productTitle?: string;
  }>({ type: null, productId: '' });
  const limit = 20;

  // TanStack Query custom hook to fetch products
  const { data, isLoading: loading, error } = useProductsQuery({
    page,
    limit,
    search,
    status: statusFilter,
  });

  const products = data?.data || [];
  const total = data?.pagination?.total || 0;
  const counts = data?.counts || { active: 0, draft: 0, archived: 0 };

  useEffect(() => {
    if (error) {
      console.error('Error fetching products:', error);
      toast.error('Không thể tải danh sách sản phẩm');
    }
  }, [error]);

  // TanStack Query mutations
  const archiveMutation = useArchiveProduct(() => {
    setDialog({ type: null, productId: '' });
  });

  const restoreMutation = useRestoreProduct(() => {
    setDialog({ type: null, productId: '' });
  });

  const hardDeleteMutation = useHardDeleteProduct(() => {
    setDialog({ type: null, productId: '', productTitle: '' });
  });

  const handleArchive = (id: string) => setDialog({ type: 'archive', productId: id });
  const confirmArchive = () => archiveMutation.mutate(dialog.productId);

  const handleRestore = (id: string) => setDialog({ type: 'restore', productId: id });
  const confirmRestore = () => restoreMutation.mutate(dialog.productId);

  const handleHardDelete = (id: string, title: string) => setDialog({ type: 'delete', productId: id, productTitle: title });
  const confirmHardDelete = () => hardDeleteMutation.mutate(dialog.productId);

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

      <div className="bg-white rounded-lg border">
        <ProductsFilter
          status={statusFilter}
          onStatusChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          counts={counts}
        />

        <ProductsTable
          products={products}
          total={total}
          loading={loading}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onArchive={handleArchive}
          onRestore={handleRestore}
          onHardDelete={handleHardDelete}
          onUpdate={() => queryClient.invalidateQueries({ queryKey: ['products'] })}
        />
      </div>

      {/* Dialogs */}
      <DeleteConfirmDialog
        open={dialog.type === 'delete'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmHardDelete}
        productTitle={dialog.productTitle || ''}
        isLoading={hardDeleteMutation.isPending}
      />

      <ConfirmDialog
        open={dialog.type === 'archive'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmArchive}
        title="Lưu trữ sản phẩm?"
        description="Sản phẩm sẽ không còn hiển thị trên trang web. Bạn có thể khôi phục lại sau."
        confirmText="Lưu trữ"
        isLoading={archiveMutation.isPending}
      />

      <ConfirmDialog
        open={dialog.type === 'restore'}
        onOpenChange={(open) => !open && setDialog({ type: null, productId: '' })}
        onConfirm={confirmRestore}
        title="Khôi phục sản phẩm?"
        description="Sản phẩm sẽ được chuyển về trạng thái Hoạt động và hiển thị trở lại trên trang web."
        confirmText="Khôi phục"
        isLoading={restoreMutation.isPending}
      />
    </div>
  );
}
