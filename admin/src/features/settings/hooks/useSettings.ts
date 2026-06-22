import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsAPI } from '@/features/settings/services/settingsApi';
import { message } from 'antd';

export function useSettingsQuery() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsAPI.getAll(),
  });
}

export function useUpdateSettingMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      settingsAPI.update(key, { value }),
    onSuccess: () => {
      message.success('Đã cập nhật cài đặt thành công!');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi cập nhật cài đặt');
    },
  });
}

export function useDeleteSettingMutation(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (key: string) => settingsAPI.delete(key),
    onSuccess: () => {
      message.success('Đã xóa cài đặt thành công!');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error(err);
      message.error(err.message || 'Lỗi khi xóa cài đặt');
    },
  });
}
