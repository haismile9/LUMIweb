import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShippingZoneDto } from './dto/create-shipping-zone.dto';
import { UpdateShippingZoneDto } from './dto/update-shipping-zone.dto';
import { AssignLocationDto } from './dto/assign-location.dto';
import { CreateShippingZoneRateDto } from './dto/create-shipping-zone-rate.dto';
import { UpdateShippingZoneRateDto } from './dto/update-shipping-zone-rate.dto';

@Injectable()
export class ShippingZonesService {
  constructor(private readonly prisma: PrismaService) {}

  // ============================================
  // ZONE CRUD
  // ============================================

  async findAll() {
    const zones = await this.prisma.shippingZone.findMany({
      include: {
        locations: {
          include: {
            province: {
              select: { code: true, name: true, fullName: true },
            },
          },
        },
        rates: {
          where: { isActive: true },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { position: 'asc' },
    });

    return { data: zones, total: zones.length };
  }

  async findOne(id: string) {
    const zone = await this.prisma.shippingZone.findUnique({
      where: { id },
      include: {
        locations: {
          include: {
            province: {
              select: { code: true, name: true, fullName: true },
            },
          },
        },
        rates: { orderBy: { position: 'asc' } },
      },
    });

    if (!zone) throw new NotFoundException('Shipping zone không tồn tại');
    return zone;
  }

  async create(dto: CreateShippingZoneDto) {
    return this.prisma.shippingZone.create({ data: dto });
  }

  async update(id: string, dto: UpdateShippingZoneDto) {
    await this.findOne(id);
    return this.prisma.shippingZone.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.shippingZone.delete({ where: { id } });
  }

  // ============================================
  // LOCATION MANAGEMENT (Tỉnh/thành → Zone)
  // ============================================

  async assignLocation(zoneId: string, dto: AssignLocationDto) {
    await this.findOne(zoneId);

    // Validate province tồn tại
    const province = await this.prisma.province.findUnique({
      where: { code: dto.provinceCode },
    });
    if (!province) {
      throw new NotFoundException(
        `Tỉnh/thành với mã "${dto.provinceCode}" không tồn tại`,
      );
    }

    // Kiểm tra tỉnh đã thuộc zone khác chưa (unique constraint)
    const existing = await this.prisma.shippingZoneLocation.findUnique({
      where: { provinceCode: dto.provinceCode },
      include: { zone: { select: { id: true, name: true } } },
    });

    if (existing && existing.zoneId !== zoneId) {
      throw new ConflictException(
        `Tỉnh/thành "${province.name}" đã thuộc zone "${existing.zone.name}". ` +
          `Hãy xóa khỏi zone đó trước.`,
      );
    }

    if (existing && existing.zoneId === zoneId) {
      throw new BadRequestException(
        `Tỉnh/thành "${province.name}" đã thuộc zone này rồi`,
      );
    }

    return this.prisma.shippingZoneLocation.create({
      data: { zoneId, provinceCode: dto.provinceCode },
      include: {
        province: { select: { code: true, name: true, fullName: true } },
      },
    });
  }

  /**
   * Bulk assign nhiều tỉnh/thành vào zone trong 1 transaction.
   * Bỏ qua tỉnh đã thuộc zone này (idempotent).
   * Trả lỗi nếu bất kỳ tỉnh nào đã thuộc zone khác.
   */
  async bulkAssignLocations(zoneId: string, provinceCodes: string[]) {
    await this.findOne(zoneId);

    if (provinceCodes.length === 0) {
      return { added: [], skipped: [], total: 0 };
    }

    // Validate tất cả province có tồn tại
    const provinces = await this.prisma.province.findMany({
      where: { code: { in: provinceCodes } },
      select: { code: true, name: true, fullName: true },
    });

    const foundCodes = new Set(provinces.map((p) => p.code));
    const notFound = provinceCodes.filter((c) => !foundCodes.has(c));
    if (notFound.length > 0) {
      throw new NotFoundException(
        `Không tìm thấy tỉnh/thành: ${notFound.join(', ')}`,
      );
    }

    // Kiểm tra conflict với zone khác
    const existingLocations = await this.prisma.shippingZoneLocation.findMany({
      where: { provinceCode: { in: provinceCodes } },
      include: { zone: { select: { id: true, name: true } } },
    });

    const conflicts = existingLocations.filter((l) => l.zoneId !== zoneId);
    if (conflicts.length > 0) {
      const names = conflicts
        .map((l) => {
          const p = provinces.find((pr) => pr.code === l.provinceCode);
          return `"${p?.name ?? l.provinceCode}" (zone: ${l.zone.name})`;
        })
        .join(', ');
      throw new ConflictException(
        `Các tỉnh/thành sau đã thuộc zone khác: ${names}`,
      );
    }

    // Tỉnh đã thuộc đúng zone này rồi — bỏ qua (idempotent)
    const alreadyInZone = new Set(
      existingLocations.filter((l) => l.zoneId === zoneId).map((l) => l.provinceCode),
    );
    const toInsert = provinceCodes.filter((c) => !alreadyInZone.has(c));

    // Insert tất cả trong 1 transaction
    const created = await this.prisma.$transaction(
      toInsert.map((code) =>
        this.prisma.shippingZoneLocation.create({
          data: { zoneId, provinceCode: code },
          include: {
            province: { select: { code: true, name: true, fullName: true } },
          },
        }),
      ),
    );

    return {
      added: created.length,
      skipped: alreadyInZone.size,
      total: provinceCodes.length,
      locations: created,
    };
  }

  async removeLocation(zoneId: string, provinceCode: string) {
    await this.findOne(zoneId);

    const location = await this.prisma.shippingZoneLocation.findFirst({
      where: { zoneId, provinceCode },
    });

    if (!location) {
      throw new NotFoundException(
        `Tỉnh/thành "${provinceCode}" không thuộc zone này`,
      );
    }

    return this.prisma.shippingZoneLocation.delete({
      where: { id: location.id },
    });
  }

  // ============================================
  // RATE MANAGEMENT (Mức phí trong zone)
  // ============================================

  async createRate(zoneId: string, dto: CreateShippingZoneRateDto) {
    await this.findOne(zoneId);

    if (
      dto.minWeight !== undefined &&
      dto.maxWeight !== undefined &&
      dto.minWeight > dto.maxWeight
    ) {
      throw new BadRequestException(
        'minWeight không được lớn hơn maxWeight',
      );
    }

    return this.prisma.shippingZoneRate.create({
      data: { ...dto, zoneId },
    });
  }

  async updateRate(
    zoneId: string,
    rateId: string,
    dto: UpdateShippingZoneRateDto,
  ) {
    const rate = await this.prisma.shippingZoneRate.findFirst({
      where: { id: rateId, zoneId },
    });

    if (!rate) {
      throw new NotFoundException('Rate không tồn tại trong zone này');
    }

    return this.prisma.shippingZoneRate.update({
      where: { id: rateId },
      data: dto,
    });
  }

  async removeRate(zoneId: string, rateId: string) {
    const rate = await this.prisma.shippingZoneRate.findFirst({
      where: { id: rateId, zoneId },
    });

    if (!rate) {
      throw new NotFoundException('Rate không tồn tại trong zone này');
    }

    return this.prisma.shippingZoneRate.delete({ where: { id: rateId } });
  }

  // ============================================
  // LOOKUP — Dùng bởi calculate shipping
  // ============================================

  /**
   * Tìm zone phù hợp cho một tỉnh/thành cụ thể.
   * Logic: zone có location khớp → ưu tiên theo position.
   * Fallback: zone không có location nào (= "Toàn quốc" zone).
   */
  async findZoneForProvince(provinceCode: string) {
    // 1. Tìm zone có location khớp
    const location = await this.prisma.shippingZoneLocation.findUnique({
      where: { provinceCode },
      include: {
        zone: {
          include: {
            rates: {
              where: { isActive: true },
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (location?.zone?.isActive) {
      return location.zone;
    }

    // 2. Fallback: zone không có bất kỳ location cụ thể nào = "Toàn quốc"
    const fallbackZone = await this.prisma.shippingZone.findFirst({
      where: {
        isActive: true,
        locations: { none: {} }, // Zone không gán tỉnh nào cụ thể
      },
      include: {
        rates: {
          where: { isActive: true },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { position: 'asc' },
    });

    return fallbackZone;
  }
}
