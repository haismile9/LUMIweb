import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shippingMethodsAPI } from '@/features/shipping/services/shippingApi';
import { message } from 'antd';

export function useShippingMethodsQuery() {
  return useQuery({
    queryKey: ['shipping-methods'],
    queryFn: () => shippingMethodsAPI.getAll(),
  });
}

export function useShippingMethodDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['shipping-method', id],
    queryFn: () => shippingMethodsAPI.getById(id!),
    enabled: !!id,
  });
}

export function useCreateShippingMethodMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => shippingMethodsAPI.create(data),
    onSuccess: () => {
      message.success('Đã tạo phương thức vận chuyển mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['shipping-methods'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể tạo phương thức vận chuyển');
    },
  });
}

export function useUpdateShippingMethodMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      shippingMethodsAPI.update(id, data),
    onSuccess: (_, variables) => {
      message.success('Đã cập nhật phương thức vận chuyển thành công!');
      queryClient.invalidateQueries({ queryKey: ['shipping-methods'] });
      queryClient.invalidateQueries({ queryKey: ['shipping-method', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể cập nhật phương thức vận chuyển');
    },
  });
}

export function useDeleteShippingMethodMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => shippingMethodsAPI.delete(id),
    onSuccess: () => {
      message.success('Đã xóa phương thức vận chuyển thành công!');
      queryClient.invalidateQueries({ queryKey: ['shipping-methods'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể xóa phương thức vận chuyển');
    },
  });
}
