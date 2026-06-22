import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { couponsAPI } from '@/features/coupons/services/couponsApi';
import { toast } from 'sonner';
import { message } from 'antd';

export function useCouponsQuery(searchQuery?: string) {
  return useQuery({
    queryKey: ['coupons', { search: searchQuery }],
    queryFn: () => couponsAPI.getAll({ search: searchQuery || undefined }),
  });
}

export function useCouponDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['coupon', id],
    queryFn: () => couponsAPI.getById(id!),
    enabled: !!id,
  });
}

export function useCreateCouponMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: any) => couponsAPI.create(data),
    onSuccess: () => {
      toast.success('Đã tạo mã giảm giá mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      toast.error(err.message || 'Không thể tạo mã giảm giá');
    },
  });
}

export function useUpdateCouponMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      couponsAPI.update(id, data),
    onSuccess: (_, variables) => {
      toast.success('Đã cập nhật mã giảm giá thành công!');
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      queryClient.invalidateQueries({ queryKey: ['coupon', variables.id] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      toast.error(err.message || 'Không thể cập nhật mã giảm giá');
    },
  });
}

export function useDeleteCouponMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => couponsAPI.delete(id),
    onSuccess: () => {
      message.success('Đã xóa mã giảm giá thành công!');
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Không thể xóa mã giảm giá');
    },
  });
}
