import { useMutation } from '@tanstack/react-query';
import { authAPI } from '@/features/auth/services/authApi';
import { useAuthStore } from '@/store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { notification } from 'antd';
import { LoginFormValues } from '@/types/auth';

export function useLoginMutation() {
  const { setCredentials } = useAuthStore();
  const navigate = useNavigate();
  const [api, contextHolder] = notification.useNotification();

  const mutation = useMutation({
    mutationFn: (values: LoginFormValues) => authAPI.login(values),
    onSuccess: (data: any) => {
      setCredentials({ user: data.user, accessToken: data.accessToken });
      
      api.success({
        message: 'Đăng nhập thành công!',
        placement: 'topRight',
      });
      
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 100);
    },
    onError: (error: any) => {
      api.error({
        message: 'Đăng nhập thất bại',
        description: error.message || 'Vui lòng kiểm tra lại thông tin',
        placement: 'topRight',
      });
    }
  });

  return { mutation, contextHolder };
}
