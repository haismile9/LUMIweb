import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pagesAPI } from '@/features/cms/services/pagesApi';
import { message } from 'antd';

interface PagesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export function usePagesQuery(params: PagesQueryParams) {
  return useQuery({
    queryKey: ['pages', params],
    queryFn: () => pagesAPI.getAll(params),
  });
}

export function usePageDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['page', id],
    queryFn: () => pagesAPI.getById(id!),
    enabled: !!id,
  });
}

export function useCreatePageMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => pagesAPI.create(data),
    onSuccess: () => {
      message.success('Đã tạo trang mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['pages'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể tạo trang');
    },
  });
}

export function useUpdatePageMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      pagesAPI.update(id, data),
    onSuccess: (_, variables) => {
      message.success('Đã cập nhật trang thành công!');
      queryClient.invalidateQueries({ queryKey: ['pages'] });
      queryClient.invalidateQueries({ queryKey: ['page', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể cập nhật trang');
    },
  });
}

export function useDeletePageMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => pagesAPI.delete(id),
    onSuccess: () => {
      message.success('Đã xóa trang thành công!');
      queryClient.invalidateQueries({ queryKey: ['pages'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể xóa trang');
    },
  });
}
