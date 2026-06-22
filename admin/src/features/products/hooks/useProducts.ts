import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { productsAPI } from '@/features/products/services/productsApi';
import { toast } from 'sonner';

export function useProductsQuery(params: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productsAPI.getAll({
      page: params.page,
      limit: params.limit,
      ...(params.search && { search: params.search }),
      ...(params.status !== 'ALL' && { status: params.status }),
    }),
    placeholderData: keepPreviousData,
  });
}

export function useArchiveProduct(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsAPI.delete(id),
    onSuccess: () => {
      toast.success('Lưu trữ sản phẩm thành công');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err: any) => {
      console.error('Error archiving product:', err);
      toast.error('Có lỗi xảy ra khi lưu trữ sản phẩm');
    }
  });
}

export function useRestoreProduct(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsAPI.restore(id),
    onSuccess: () => {
      toast.success('Khôi phục sản phẩm thành công');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err: any) => {
      console.error('Error restoring product:', err);
      toast.error('Có lỗi xảy ra khi khôi phục sản phẩm');
    }
  });
}

export function useHardDeleteProduct(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsAPI.hardDelete(id),
    onSuccess: () => {
      toast.success('Xóa vĩnh viễn sản phẩm thành công');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      if (onSuccessCallback) onSuccessCallback();
    },
    onError: (err: any) => {
      console.error('Error hard deleting product:', err);
      toast.error(err.message || 'Không thể xóa sản phẩm');
    }
  });
}
