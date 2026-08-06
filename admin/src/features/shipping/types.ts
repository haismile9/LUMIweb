// ============================================================
// Shipping Zone Types
// Mirrors backend Prisma models
// ============================================================

export interface Province {
  code: string;
  name: string;
  nameEn?: string;
  fullName: string;
  fullNameEn?: string;
  codeName?: string;
}

export interface ShippingZoneLocation {
  id: string;
  zoneId: string;
  provinceCode: string;
  province: Pick<Province, 'code' | 'name' | 'fullName'>;
}

export interface ShippingZoneRate {
  id: string;
  zoneId: string;
  name: string;
  price: string | number;
  freeShippingThreshold?: string | number | null;
  minWeight?: string | number | null;
  maxWeight?: string | number | null;
  estimatedDays?: number | null;
  estimatedDaysMax?: number | null;
  isActive: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingZone {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
  locations: ShippingZoneLocation[];
  rates: ShippingZoneRate[];
}

// ── DTOs ────────────────────────────────────────────────────

export interface CreateZoneDto {
  name: string;
  description?: string;
  isActive?: boolean;
  position?: number;
}

export type UpdateZoneDto = Partial<CreateZoneDto>;

export interface CreateRateDto {
  name: string;
  price: number;
  freeShippingThreshold?: number;
  minWeight?: number;
  maxWeight?: number;
  estimatedDays?: number;
  estimatedDaysMax?: number;
  isActive?: boolean;
  position?: number;
}

export type UpdateRateDto = Partial<CreateRateDto>;
