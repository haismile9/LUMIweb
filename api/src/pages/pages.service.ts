import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { PageQueryDto } from './dto/page-query.dto';
import { PageStatus } from '@prisma/client';

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePageDto) {
    const existing = await this.prisma.page.findUnique({
      where: { handle: dto.handle }
    });

    if (existing) {
      throw new BadRequestException('Đường dẫn (handle) đã tồn tại');
    }

    return this.prisma.page.create({ data: dto });
  }

  async findAll(query: PageQueryDto) {
    const { page = 1, limit = 10, search, status } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { handle: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [pages, total] = await Promise.all([
      this.prisma.page.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          handle: true,
          bodySummary: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        } // Don't return the full body for the list API to save bandwidth
      }),
      this.prisma.page.count({ where }),
    ]);

    return {
      data: pages,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneById(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Trang không tồn tại');
    return page;
  }

  async findOneByHandle(handle: string) {
    const page = await this.prisma.page.findUnique({ 
      where: { handle } 
    });
    
    if (!page) throw new NotFoundException('Trang không tồn tại');
    
    // Only return published pages via handle (used by public storefront)
    if (page.status !== PageStatus.PUBLISHED) {
      throw new NotFoundException('Trang không khả dụng');
    }

    return page;
  }

  async update(id: string, dto: UpdatePageDto) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Trang không tồn tại');

    if (dto.handle && dto.handle !== page.handle) {
      const existing = await this.prisma.page.findUnique({
        where: { handle: dto.handle }
      });
      if (existing) throw new BadRequestException('Đường dẫn (handle) đã tồn tại');
    }

    return this.prisma.page.update({
      where: { id },
      data: dto,
    });
  }

  async publish(id: string) {
    return this.update(id, { status: PageStatus.PUBLISHED } as UpdatePageDto);
  }

  async unpublish(id: string) {
    return this.update(id, { status: PageStatus.DRAFT } as UpdatePageDto);
  }

  async remove(id: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Trang không tồn tại');

    return this.prisma.page.delete({ where: { id } });
  }
}
