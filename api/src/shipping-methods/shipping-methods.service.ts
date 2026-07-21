import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShippingMethodDto } from './dto/create-shipping-method.dto';
import { UpdateShippingMethodDto } from './dto/update-shipping-method.dto';
import { CalculateShippingDto } from './dto/calculate-shipping.dto';

@Injectable()
export class ShippingMethodsService {
  constructor(private readonly prisma: PrismaService) {}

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

  async calculate(dto: CalculateShippingDto) {
    const { shippingMethodCode, subtotal } = dto;

    const method = await this.prisma.shippingMethod.findUnique({
      where: { code: shippingMethodCode }
    });

    if (!method || !method.isActive) {
      throw new BadRequestException('Phương thức vận chuyển không hợp lệ hoặc đã ngừng hoạt động');
    }

    let cost = Number(method.price);

    if (method.freeShippingThreshold && subtotal >= Number(method.freeShippingThreshold)) {
      cost = 0;
    }

    return {
      shippingMethod: method.name,
      code: method.code,
      cost,
      estimatedDays: method.estimatedDays,
      estimatedDaysMax: method.estimatedDaysMax,
      isFree: cost === 0
    };
  }
}
