import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export const PRODUCT_DETAIL_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  images: {
    orderBy: { position: 'asc' as const },
  },
  variants: {
    orderBy: { position: 'asc' as const },
    include: {
      images: {
        orderBy: { position: 'asc' as const },
      },
    },
  },
  options: {
    orderBy: { position: 'asc' as const },
    include: {
      values: {
        orderBy: { position: 'asc' as const },
      },
    },
  },
} as const;

export const PRODUCT_LIST_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  images: {
    orderBy: { position: 'asc' as const },
    take: 5,
  },
  variants: {
    orderBy: { position: 'asc' as const },
    take: 10,
    select: {
      id: true,
      title: true,
      sku: true,
      price: true,
      compareAtPrice: true,
      availableForSale: true,
      inventoryQuantity: true,
      inventoryPolicy: true,
      selectedOptions: true,
    },
  },
  options: {
    orderBy: { position: 'asc' as const },
    include: {
      values: {
        orderBy: { position: 'asc' as const },
      },
    },
  },
} as const;

@Injectable()
export class ProductRepository {
  constructor(private prisma: PrismaService) {}

  async findManyWithPagination(
    where: Prisma.ProductWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.ProductOrderByWithRelationInput,
  ) {
    return this.prisma.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: PRODUCT_LIST_INCLUDE,
    });
  }

  async count(where: Prisma.ProductWhereInput) {
    return this.prisma.product.count({ where });
  }

  async findOneByHandle(handle: string) {
    return this.prisma.product.findFirst({
      where: { handle, status: 'ACTIVE', availableForSale: true },
      include: {
        ...PRODUCT_DETAIL_INCLUDE,
        reviews: {
          where: { status: 'APPROVED' },
          select: { rating: true },
        },
      },
    });
  }

  async findOneById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: PRODUCT_DETAIL_INCLUDE,
    });
  }

  async getStatusCounts() {
    const statusCounts = await this.prisma.product.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const counts = { active: 0, draft: 0, archived: 0 };
    for (const row of statusCounts) {
      counts[String(row.status).toLowerCase()] = row._count._all;
    }

    return counts;
  }

  async create(data: Prisma.ProductCreateInput) {
    return this.prisma.product.create({
      data,
      include: {
        images: true,
        variants: true,
        options: {
          include: { values: true },
        },
      },
    });
  }

  async findByIdWithImagesAndVariants(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });
  }
  
  async deleteProduct(id: string) {
    return this.prisma.product.delete({ where: { id } });
  }

  async archiveProduct(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { status: 'ARCHIVED', availableForSale: false },
    });
  }
  
  async getOrderCountForProduct(productId: string) {
    return this.prisma.orderItem.count({ where: { productId } });
  }
}
