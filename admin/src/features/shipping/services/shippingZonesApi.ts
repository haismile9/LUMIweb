import api from '@/lib/axios';
import type {
  ShippingZone,
  CreateZoneDto,
  UpdateZoneDto,
  CreateRateDto,
  UpdateRateDto,
} from '../types';

export const shippingZonesAPI = {
  // ── Zone CRUD ────────────────────────────────────────────

  getAll: async (): Promise<{ data: ShippingZone[]; total: number }> => {
    const res = await api.get('/shipping-zones');
    return res.data;
  },

  getById: async (id: string): Promise<ShippingZone> => {
    const res = await api.get(`/shipping-zones/${id}`);
    return res.data;
  },

  create: async (dto: CreateZoneDto): Promise<ShippingZone> => {
    const res = await api.post('/shipping-zones', dto);
    return res.data;
  },

  update: async (id: string, dto: UpdateZoneDto): Promise<ShippingZone> => {
    const res = await api.patch(`/shipping-zones/${id}`, dto);
    return res.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/shipping-zones/${id}`);
  },

  // ── Location Management ──────────────────────────────────

  assignLocation: async (zoneId: string, provinceCode: string) => {
    const res = await api.post(`/shipping-zones/${zoneId}/locations`, {
      provinceCode,
    });
    return res.data;
  },

  bulkAssignLocations: async (zoneId: string, provinceCodes: string[]) => {
    const res = await api.post(`/shipping-zones/${zoneId}/locations/bulk`, {
      provinceCodes,
    });
    return res.data;
  },

  removeLocation: async (zoneId: string, provinceCode: string) => {
    await api.delete(`/shipping-zones/${zoneId}/locations/${provinceCode}`);
  },

  // ── Rate Management ──────────────────────────────────────

  createRate: async (zoneId: string, dto: CreateRateDto) => {
    const res = await api.post(`/shipping-zones/${zoneId}/rates`, dto);
    return res.data;
  },

  updateRate: async (zoneId: string, rateId: string, dto: UpdateRateDto) => {
    const res = await api.patch(
      `/shipping-zones/${zoneId}/rates/${rateId}`,
      dto,
    );
    return res.data;
  },

  removeRate: async (zoneId: string, rateId: string) => {
    await api.delete(`/shipping-zones/${zoneId}/rates/${rateId}`);
  },
};
