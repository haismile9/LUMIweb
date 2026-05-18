import { useQuery } from '@tanstack/react-query';
import { statsAPI } from '@/lib/api';

export function useDashboardStatsQuery(period: 'weekly' | 'monthly') {
  return useQuery({
    queryKey: ['dashboard-stats', period],
    queryFn: () => statsAPI.getDashboard(period),
  });
}
