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

  async findManySortedByPrice(
    where: Prisma.ProductWhereInput,
    skip: number,
    take: number,
    sortDir: 'asc' | 'desc',
  ) {
    // 1. Fetch only IDs and Prices to minimize memory usage
    const allProducts = await this.prisma.product.findMany({
      where,
      select: {
        id: true,
        variants: { select: { price: true } },
      },
    });

    // 2. Sort in memory (tiny payload)
    allProducts.sort((a, b) => {
      const priceA = a.variants?.length ? Math.min(...a.variants.map((v) => Number(v.price))) : 0;
      const priceB = b.variants?.length ? Math.min(...b.variants.map((v) => Number(v.price))) : 0;
      return sortDir === 'asc' ? priceA - priceB : priceB - priceA;
    });

    // 3. Paginate IDs
    const pagedIds = allProducts.slice(skip, skip + take).map((p) => p.id);

    if (pagedIds.length === 0) return [];

    // 4. Fetch full data for the paginated IDs
    const products = await this.prisma.product.findMany({
      where: { id: { in: pagedIds } },
      include: PRODUCT_LIST_INCLUDE,
    });

    // 5. Restore sorted order
    return products.sort((a, b) => pagedIds.indexOf(a.id) - pagedIds.indexOf(b.id));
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

  async updateProductWithTransaction(id: string, data: Prisma.ProductUpdateInput, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    return client.product.update({
      where: { id },
      data,
      include: { images: true, variants: true, options: { include: { values: true } } },
    });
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
