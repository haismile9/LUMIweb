import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class CollectionsRepository {
  constructor(private prisma: PrismaService) {}

  async findMany(args?: Prisma.CollectionFindManyArgs) {
    return this.prisma.collection.findMany(args);
  }

  async findUnique(args: Prisma.CollectionFindUniqueArgs) {
    return this.prisma.collection.findUnique(args);
  }

  async countProducts(collectionId: string) {
    return this.prisma.collectionProduct.count({
      where: { collectionId },
    });
  }

  async create(args: Prisma.CollectionCreateArgs) {
    return this.prisma.collection.create(args);
  }

  async update(args: Prisma.CollectionUpdateArgs) {
    return this.prisma.collection.update(args);
  }

  async delete(args: Prisma.CollectionDeleteArgs) {
    return this.prisma.collection.delete(args);
  }

  async upsertCollectionProducts(collectionId: string, productIds: string[]) {
    return this.prisma.$transaction(
      productIds.map((productId, index) =>
        this.prisma.collectionProduct.upsert({
          where: { collectionId_productId: { collectionId, productId } },
          create: { collectionId, productId, position: index },
          update: { position: index },
        }),
      ),
    );
  }

  async deleteCollectionProducts(collectionId: string, productIds: string[]) {
    return this.prisma.collectionProduct.deleteMany({
      where: { collectionId, productId: { in: productIds } },
    });
  }

  async findManyCollectionProducts(args: Prisma.CollectionProductFindManyArgs) {
    return this.prisma.collectionProduct.findMany(args);
  }

  async countCollectionProducts(args: Prisma.CollectionProductCountArgs) {
    return this.prisma.collectionProduct.count(args);
  }

  async getSortedProductIdsByPrice(collectionId: string, order: 'ASC' | 'DESC', limit: number, offset: number): Promise<string[]> {
    const result = await this.prisma.$queryRawUnsafe<any[]>(`
      SELECT cp."productId"
      FROM "collection_products" cp
      JOIN "products" p ON cp."productId" = p.id
      JOIN "product_variants" pv ON pv."productId" = p.id
      WHERE cp."collectionId" = $1 AND p.status = 'ACTIVE' AND p."availableForSale" = true
      GROUP BY cp."productId"
      ORDER BY MIN(pv.price) ${order}
      LIMIT $2 OFFSET $3
    `, collectionId, limit, offset);
    return result.map(row => row.productId);
  }
}
