import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VariantRepository {
  constructor(private prisma: PrismaService) {}

  async getVariantsByProductId(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          orderBy: { position: 'asc' },
          include: { images: true },
        },
      },
    });
    return product;
  }

  async getProductWithVariants(productId: string) {
    return this.prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
  }

  /**
   * Asserts that the incoming SKUs are not already taken by other products.
   * Can accept a transaction client.
   */
  async assertVariantSkusAvailable(tx: Prisma.TransactionClient, variants: any[]) {
    const incomingSkus = variants
      .map(v => v.sku?.trim())
      .filter((sku): sku is string => !!sku);

    if (incomingSkus.length === 0) return;

    const incomingIds = variants
      .map(v => v.id)
      .filter((id): id is string => !!id);

    const duplicateSkus = await tx.productVariant.findMany({
      where: {
        sku: { in: incomingSkus },
        id: { notIn: incomingIds },
      },
      select: { sku: true },
    });

    if (duplicateSkus.length > 0) {
      throw new BadRequestException(
        `The following SKUs are already used by another product: ${duplicateSkus.map(v => v.sku).join(', ')}`,
      );
    }
  }

  /**
   * Syncs variants for a product within a transaction.
   */
  async syncVariants(
    tx: Prisma.TransactionClient,
    productId: string,
    existingVariants: Array<{ id: string }>,
    variants: any[],
  ) {
    const existingIds = existingVariants.map(v => v.id);
    const incomingIds = variants.filter(v => v.id).map(v => v.id);
    const idsToDelete = existingIds.filter(id => !incomingIds.includes(id));

    if (idsToDelete.length > 0) {
      const inOrders = await tx.orderItem.findMany({
        where: { variantId: { in: idsToDelete } },
        select: { variantId: true },
      });
      const orderVariantIds = inOrders.map(oi => oi.variantId);
      const safeToDelete = idsToDelete.filter(id => !orderVariantIds.includes(id));

      if (safeToDelete.length > 0) {
        await tx.productVariant.deleteMany({ where: { id: { in: safeToDelete } } });
      }
    }

    return Promise.all(variants.map((v, index) => {
      const variantData = {
        title: v.title,
        sku: (v.sku && typeof v.sku === 'string' && v.sku.trim() !== '') ? v.sku.trim() : null,
        price: v.price,
        compareAtPrice: v.compareAtPrice || null,
        inventoryQuantity: v.inventoryQuantity || 0,
        position: index,
        selectedOptions: v.selectedOptions || [],
      };

      if (v.id && existingIds.includes(v.id)) {
        return tx.productVariant.update({ where: { id: v.id }, data: variantData });
      }

      return tx.productVariant.create({ data: { ...variantData, productId } });
    }));
  }
}
