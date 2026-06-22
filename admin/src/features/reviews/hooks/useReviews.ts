import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsAPI } from '@/features/reviews/services/reviewsApi';
import { message } from 'antd';

export function useReviewsQuery(statusFilter?: string) {
  return useQuery({
    queryKey: ['reviews', { status: statusFilter }],
    queryFn: () =>
      reviewsAPI.getAll({
        page: 1,
        limit: 50,
        status: statusFilter || undefined,
      }),
  });
}

export function useModerateReviewMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status, response }: { id: string; status: string; response?: string }) =>
      reviewsAPI.moderate(id, status, response),
    onSuccess: (_, variables) => {
      message.success(
        `Đã ${variables.status === 'APPROVED' ? 'phê duyệt' : 'từ chối'} thành công!`
      );
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi kiểm duyệt đánh giá');
    },
  });
}

export function useApprovePhotoMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (filename: string) => reviewsAPI.approvePhoto(filename),
    onSuccess: () => {
      message.success('Đã duyệt ảnh và chuyển sang public bucket!');
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error('Lỗi khi duyệt ảnh: ' + err.message);
    },
  });
}

export function useDeletePhotoMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ filename, bucket }: { filename: string; bucket: 'pending' | 'public' }) =>
      reviewsAPI.deletePhoto(filename, bucket),
    onSuccess: () => {
      message.success('Đã xóa ảnh thành công!');
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error('Lỗi khi xóa ảnh: ' + err.message);
    },
  });
}
