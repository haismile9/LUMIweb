import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lấy danh sách 34 tỉnh/thành phố (theo cấu trúc hành chính VN từ 1/7/2025)
   */
  async findAllProvinces() {
    const provinces = await this.prisma.province.findMany({
      select: {
        code: true,
        name: true,
        nameEn: true,
        fullName: true,
        fullNameEn: true,
        codeName: true,
      },
      orderBy: { code: 'asc' },
    });

    return { data: provinces, total: provinces.length };
  }

  /**
   * Lấy danh sách xã/phường theo tỉnh/thành
   */
  async findWardsByProvince(provinceCode: string) {
    // Validate province tồn tại
    const province = await this.prisma.province.findUnique({
      where: { code: provinceCode },
      select: { code: true, name: true, fullName: true },
    });

    if (!province) {
      throw new NotFoundException(
        `Tỉnh/thành với mã "${provinceCode}" không tồn tại`,
      );
    }

    const wards = await this.prisma.ward.findMany({
      where: { provinceCode },
      select: {
        code: true,
        name: true,
        nameEn: true,
        fullName: true,
        codeName: true,
        provinceCode: true,
      },
      orderBy: { code: 'asc' },
    });

    return {
      province,
      data: wards,
      total: wards.length,
    };
  }
}
