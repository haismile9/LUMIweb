import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const data = await this.prisma.setting.findMany({ orderBy: { key: 'asc' } });
    const settings = data.reduce((acc, setting) => {
      acc[setting.key] = this.castValue(setting.value, setting.type);
      return acc;
    }, {} as Record<string, any>);

    return { data, settings };
  }

  async findByKey(key: string) {
    const setting = await this.prisma.setting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException('Setting not found');
    return { ...setting, parsedValue: this.castValue(setting.value, setting.type) };
  }

  async upsert(key: string, dto: any) {
    if (!key) throw new BadRequestException('Setting key is required');

    return this.prisma.setting.upsert({
      where: { key },
      create: {
        key,
        value: String(dto.value ?? ''),
        type: dto.type || 'string',
        description: dto.description,
      },
      update: {
        value: String(dto.value ?? ''),
        ...(dto.type && { type: dto.type }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });
  }

  async bulkUpdate(dto: any) {
    const updates = Array.isArray(dto.updates)
      ? dto.updates
      : Object.entries(dto.settings || {}).map(([key, value]) => ({ key, value }));

    if (!updates.length) throw new BadRequestException('No settings to update');

    const data = await this.prisma.$transaction(
      updates.map((item: any) =>
        this.prisma.setting.upsert({
          where: { key: item.key },
          create: {
            key: item.key,
            value: String(item.value ?? ''),
            type: item.type || 'string',
            description: item.description,
          },
          update: {
            value: String(item.value ?? ''),
            ...(item.type && { type: item.type }),
            ...(item.description !== undefined && { description: item.description }),
          },
        }),
      ),
    );

    return { data, message: `${data.length} settings updated successfully` };
  }

  async remove(key: string) {
    await this.findByKey(key);
    await this.prisma.setting.delete({ where: { key } });
    return { success: true };
  }

  private castValue(value: string, type: string) {
    if (type === 'number') return Number(value);
    if (type === 'boolean') return value === 'true';
    if (type === 'json') {
      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    }
    return value;
  }
}
