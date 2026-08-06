import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShippingMethodDto } from './dto/create-shipping-method.dto';
import { UpdateShippingMethodDto } from './dto/update-shipping-method.dto';
import { CalculateShippingDto } from './dto/calculate-shipping.dto';
import { ShippingZonesService } from '../shipping-zones/shipping-zones.service';

@Injectable()
export class ShippingMethodsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shippingZonesService: ShippingZonesService,
  ) {}

  async create(dto: CreateShippingMethodDto) {
    const existing = await this.prisma.shippingMethod.findUnique({
      where: { code: dto.code }
    });

    if (existing) {
      throw new BadRequestException('Mã phương thức vận chuyển đã tồn tại');
    }

    return this.prisma.shippingMethod.create({ data: dto });
  }

  async findAll(isActive?: boolean) {
    const where = isActive !== undefined ? { isActive } : {};
    return this.prisma.shippingMethod.findMany({
      where,
      orderBy: { price: 'asc' },
    });
  }

  async findOne(id: string) {
    const method = await this.prisma.shippingMethod.findUnique({ where: { id } });
    if (!method) throw new NotFoundException('Phương thức vận chuyển không tồn tại');
    return method;
  }

  async update(id: string, dto: UpdateShippingMethodDto) {
    const method = await this.prisma.shippingMethod.findUnique({ where: { id } });
    if (!method) throw new NotFoundException('Phương thức vận chuyển không tồn tại');

    if (dto.code && dto.code !== method.code) {
      const existing = await this.prisma.shippingMethod.findUnique({
        where: { code: dto.code }
      });
      if (existing) throw new BadRequestException('Mã phương thức vận chuyển đã tồn tại');
    }

    return this.prisma.shippingMethod.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const method = await this.prisma.shippingMethod.findUnique({ where: { id } });
    if (!method) throw new NotFoundException('Phương thức vận chuyển không tồn tại');

    return this.prisma.shippingMethod.delete({ where: { id } });
  }

  /**
   * Tính phí vận chuyển khả dụng cho một đơn hàng.
   *
   * Logic: Lookup ShippingZone theo provinceCode → trả về Zone Rates.
   * Nếu tỉnh chưa được phân vào zone nào → tìm zone fallback (không có location).
   */
  async calculate(dto: CalculateShippingDto) {
    const { subtotal, provinceCode } = dto;

    if (!provinceCode) {
      throw new BadRequestException('provinceCode là bắt buộc để tính phí vận chuyển');
    }

    // Tìm zone phù hợp (zone có tỉnh đó, hoặc zone fallback không gán tỉnh nào)
    const zone = await this.shippingZonesService.findZoneForProvince(provinceCode);

    if (!zone || zone.rates.length === 0) {
      throw new BadRequestException(
        'Chưa có cấu hình phí vận chuyển cho khu vực này. Vui lòng liên hệ shop.',
      );
    }

    const availableRates = zone.rates
      .filter((rate) => rate.isActive)
      .map((rate) => {
        const baseCost = Number(rate.price);
        const isFree =
          rate.freeShippingThreshold !== null &&
          subtotal >= Number(rate.freeShippingThreshold);
        const cost = isFree ? 0 : baseCost;

        return {
          id: rate.id,
          name: rate.name,
          cost,
          isFree,
          estimatedDays: rate.estimatedDays,
          estimatedDaysMax: rate.estimatedDaysMax,
          zone: zone.name,
        };
      });

    return {
      provinceCode,
      zone: zone.name,
      rates: availableRates,
    };
  }
}

