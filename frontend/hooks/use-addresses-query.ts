import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addressesApi } from '@/lib/api-client';

export function useGetAddresses(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const response = await addressesApi.getAll();
      return response as any;
    },
    ...options,
  });
}

export function useUpdateAddress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...address }: { id: string; [key: string]: any }) => {
      const response = await addressesApi.update(id, address);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
    },
  });
}
