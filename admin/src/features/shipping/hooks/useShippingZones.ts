import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { shippingZonesAPI } from '../services/shippingZonesApi';
import type { CreateZoneDto, UpdateZoneDto, CreateRateDto, UpdateRateDto } from '../types';

const QUERY_KEYS = {
  zones: ['shipping-zones'] as const,
  zone: (id: string) => ['shipping-zones', id] as const,
};

// ── Zone Queries ─────────────────────────────────────────────

export function useShippingZonesQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.zones,
    queryFn: () => shippingZonesAPI.getAll(),
    select: (res) => res.data,
  });
}

export function useShippingZoneDetailQuery(id?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.zone(id!),
    queryFn: () => shippingZonesAPI.getById(id!),
    enabled: !!id,
  });
}

// ── Zone Mutations ───────────────────────────────────────────

export function useCreateZoneMutation(onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateZoneDto) => shippingZonesAPI.create(dto),
    onSuccess: () => {
      message.success('Đã tạo khu vực vận chuyển');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      onSuccess?.();
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể tạo khu vực');
    },
  });
}

export function useUpdateZoneMutation(onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateZoneDto }) =>
      shippingZonesAPI.update(id, dto),
    onSuccess: (_, { id }) => {
      message.success('Đã cập nhật khu vực vận chuyển');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(id) });
      onSuccess?.();
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể cập nhật khu vực');
    },
  });
}

export function useDeleteZoneMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => shippingZonesAPI.remove(id),
    onSuccess: () => {
      message.success('Đã xóa khu vực vận chuyển');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể xóa khu vực');
    },
  });
}

// ── Location Mutations ───────────────────────────────────────

export function useAssignLocationMutation(zoneId: string, onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provinceCode: string) =>
      shippingZonesAPI.assignLocation(zoneId, provinceCode),
    onSuccess: () => {
      message.success('Đã thêm tỉnh/thành vào khu vực');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || 'Không thể thêm tỉnh/thành';
      message.error(msg);
    },
  });
}

export function useBulkAssignLocationsMutation(zoneId: string, onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provinceCodes: string[]) =>
      shippingZonesAPI.bulkAssignLocations(zoneId, provinceCodes),
    onSuccess: (data) => {
      message.success(`Đã thêm ${data.added} tỉnh/thành vào khu vực`);
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || 'Không thể thêm tỉnh/thành';
      message.error(msg);
    },
  });
}

export function useRemoveLocationMutation(zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provinceCode: string) =>
      shippingZonesAPI.removeLocation(zoneId, provinceCode),
    onSuccess: () => {
      message.success('Đã gỡ tỉnh/thành khỏi khu vực');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể gỡ tỉnh/thành');
    },
  });
}

// ── Rate Mutations ───────────────────────────────────────────

export function useCreateRateMutation(zoneId: string, onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateRateDto) => shippingZonesAPI.createRate(zoneId, dto),
    onSuccess: () => {
      message.success('Đã thêm mức phí');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
      onSuccess?.();
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể thêm mức phí');
    },
  });
}

export function useUpdateRateMutation(zoneId: string, onSuccess?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ rateId, dto }: { rateId: string; dto: UpdateRateDto }) =>
      shippingZonesAPI.updateRate(zoneId, rateId, dto),
    onSuccess: () => {
      message.success('Đã cập nhật mức phí');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
      onSuccess?.();
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể cập nhật mức phí');
    },
  });
}

export function useDeleteRateMutation(zoneId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rateId: string) => shippingZonesAPI.removeRate(zoneId, rateId),
    onSuccess: () => {
      message.success('Đã xóa mức phí');
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zones });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.zone(zoneId) });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || 'Không thể xóa mức phí');
    },
  });
}
