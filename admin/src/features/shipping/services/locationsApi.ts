import api from '@/lib/axios';
import type { Province } from '../types';

interface ProvincesResponse {
  data: Province[];
  total: number;
}

interface WardsResponse {
  province: Pick<Province, 'code' | 'name' | 'fullName'>;
  data: Array<{
    code: string;
    name: string;
    nameEn?: string;
    fullName?: string;
    codeName?: string;
    provinceCode: string;
  }>;
  total: number;
}

export const locationsAPI = {
  getProvinces: async (): Promise<ProvincesResponse> => {
    const res = await api.get('/locations/provinces');
    return res.data;
  },

  getWardsByProvince: async (provinceCode: string): Promise<WardsResponse> => {
    const res = await api.get(`/locations/provinces/${provinceCode}/wards`);
    return res.data;
  },
};
