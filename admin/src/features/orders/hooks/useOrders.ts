import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersAPI } from '@/features/orders/services/ordersApi';
import { message } from 'antd';

export function useOrdersQuery({ page, limit, search, status }: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ['orders', { page, search, status }],
    queryFn: () => ordersAPI.getAll({
      page,
      limit,
      ...(search && { search }),
      ...(status && status !== 'all' && { status }),
    }),
  });
}

export function useOrderStatsQuery() {
  return useQuery({
    queryKey: ['orders', 'stats'],
    queryFn: () => ordersAPI.getStats(),
  });
}

export function useOrderDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersAPI.getById(id!),
    enabled: !!id,
  });
}

export function useUpdateOrderStatus(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ordersAPI.updateStatus(id, status),
    onSuccess: (_, variables) => {
      message.success('Cập nhật trạng thái đơn hàng thành công!');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error('Error updating status:', err);
      message.error(err.message || 'Lỗi khi cập nhật trạng thái');
    },
  });
}

export function useUpdatePaymentStatus(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ordersAPI.updatePaymentStatus(id, status),
    onSuccess: (_, variables) => {
      message.success('Cập nhật trạng thái thanh toán thành công!');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error('Error updating payment status:', err);
      message.error(err.message || 'Lỗi khi cập nhật thanh toán');
    },
  });
}

export function useUpdateTracking(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, trackingData }: { id: string; trackingData: any }) =>
      ordersAPI.updateTracking(id, trackingData),
    onSuccess: (_, variables) => {
      message.success('Cập nhật thông tin vận chuyển thành công!');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error('Error updating tracking:', err);
      message.error(err.message || 'Lỗi khi cập nhật thông tin vận chuyển');
    },
  });
}
