import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersAPI } from '@/features/users/services/usersApi';
import { message } from 'antd';

export function useUsersQuery({ page, limit, search, roleFilter }: {
  page: number;
  limit: number;
  search?: string;
  roleFilter?: string;
}) {
  return useQuery({
    queryKey: ['users', { page, search, roleFilter }],
    queryFn: () => usersAPI.getAll({
      page,
      limit,
      ...(search && { search }),
      ...(roleFilter !== 'all' && { role: roleFilter }),
    }),
    placeholderData: keepPreviousData,
  });
}

export function useUserDetailQuery(id?: string) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: () => usersAPI.getById(id!),
    enabled: !!id,
  });
}

export function useDeleteUser(onSuccessCallback?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => usersAPI.delete(userId),
    onSuccess: () => {
      message.success('Xóa người dùng thành công!');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      if (onSuccessCallback) {
        onSuccessCallback();
      }
    },
    onError: (err: any) => {
      console.error('Error deleting user:', err);
      message.error(err.message || 'Lỗi khi xóa người dùng');
    },
  });
}
