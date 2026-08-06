import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string) {
    const addresses = await this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });

    return { data: addresses, total: addresses.length };
  }

  async findOne(userId: string, id: string) {
    const address = await this.prisma.address.findUnique({ where: { id } });
    if (!address) throw new NotFoundException('Address not found');
    if (address.userId !== userId) throw new ForbiddenException('Forbidden address');
    return address;
  }

  async create(userId: string, dto: any) {
    return this.prisma.$transaction(async (tx) => {
      const existingCount = await tx.address.count({ where: { userId } });
      
      if (existingCount >= 5) {
        throw new BadRequestException('Bạn chỉ có thể lưu tối đa 5 địa chỉ');
      }

      const isDefault = dto.isDefault ?? existingCount === 0;

      if (isDefault) {
        await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      }

      return tx.address.create({
        data: this.normalizeAddress({ ...dto, userId, isDefault }) as any,
      });
    });
  }

  async update(userId: string, id: string, dto: any) {
    await this.findOne(userId, id);

    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.address.updateMany({ where: { userId, id: { not: id } }, data: { isDefault: false } });
      }

      return tx.address.update({
        where: { id },
        data: this.normalizeAddress(dto),
      });
    });
  }

  async remove(userId: string, id: string) {
    const address = await this.findOne(userId, id);
    
    return this.prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { id } });
      
      if (address.isDefault) {
        const latestAddress = await tx.address.findFirst({
          where: { userId },
          orderBy: { updatedAt: 'desc' }
        });
        
        if (latestAddress) {
          await tx.address.update({
            where: { id: latestAddress.id },
            data: { isDefault: true }
          });
        }
      }
      
      return { success: true };
    });
  }

  async setDefault(userId: string, id: string) {
    await this.findOne(userId, id);

    return this.prisma.$transaction(async (tx) => {
      await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.address.update({ where: { id }, data: { isDefault: true } });
    });
  }

  private normalizeAddress(dto: any) {
    const allowed = [
      'userId',
      'name',
      'company',
      'phone',
      'address1',
      'address2',
      'city',
      'province',
      'country',
      'zip',
      'isDefault',
    ];

    return allowed.reduce((data, key) => {
      if (dto[key] !== undefined) data[key] = dto[key];
      return data;
    }, {} as Record<string, any>);
  }
}
