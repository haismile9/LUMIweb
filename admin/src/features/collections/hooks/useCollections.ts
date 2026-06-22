import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collectionsAPI } from '@/features/collections/services/collectionsApi';
import { message } from 'antd';

export function useCollectionsQuery() {
  return useQuery({
    queryKey: ['collections'],
    queryFn: () => collectionsAPI.getAll({}),
  });
}

export function useCollectionDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['collection', id],
    queryFn: () => collectionsAPI.getById(id!),
    enabled: !!id,
  });
}

export function useCreateCollectionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => collectionsAPI.create(data),
    onSuccess: () => {
      message.success('Đã tạo bộ sưu tập thành công!');
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi tạo bộ sưu tập');
    },
  });
}

export function useUpdateCollectionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      collectionsAPI.update(id, data),
    onSuccess: (_, variables) => {
      message.success('Cập nhật bộ sưu tập thành công!');
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      queryClient.invalidateQueries({ queryKey: ['collection', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi cập nhật bộ sưu tập');
    },
  });
}

export function useDeleteCollectionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => collectionsAPI.delete(id),
    onSuccess: () => {
      message.success('Đã xóa bộ sưu tập thành công!');
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi xóa bộ sưu tập');
    },
  });
}

export function useAddProductToCollectionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, productIds }: { id: string; productIds: string[] }) =>
      collectionsAPI.addProducts(id, productIds),
    onSuccess: (_, variables) => {
      message.success('Đã thêm sản phẩm thành công!');
      queryClient.invalidateQueries({ queryKey: ['collection', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi thêm sản phẩm vào bộ sưu tập');
    },
  });
}

export function useRemoveProductFromCollectionMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, productIds }: { id: string; productIds: string[] }) =>
      collectionsAPI.removeProducts(id, productIds),
    onSuccess: (_, variables) => {
      message.success('Đã xóa sản phẩm khỏi bộ sưu tập thành công!');
      queryClient.invalidateQueries({ queryKey: ['collection', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi xóa sản phẩm khỏi bộ sưu tập');
    },
  });
}
