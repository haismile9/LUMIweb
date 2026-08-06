import { useQuery } from '@tanstack/react-query';
import { locationsAPI } from '../services/locationsApi';

/**
 * 34 tỉnh/thành VN — cached vĩnh viễn trong session.
 * Data gần như không đổi (chỉ khi có cải cách hành chính),
 * nên staleTime = Infinity là hợp lý.
 */
export function useProvincesQuery() {
  return useQuery({
    queryKey: ['locations', 'provinces'],
    queryFn: () => locationsAPI.getProvinces(),
    select: (res) => res.data,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60, // 1 hour in memory
  });
}
