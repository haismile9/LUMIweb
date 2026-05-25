import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { ProductQueryDto, ProductSortType } from './dto/product-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  async findAll(query: ProductQueryDto, userRole?: string) {
    const {
      page = 1,
      limit = 20,
      sort = ProductSortType.CREATED_DESC,
      q,
      categoryId,
      minPrice,
      maxPrice,
      tags,
      isFeatured,
      status,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (userRole === 'ADMIN' || userRole === 'STAFF') {
      if (status) where.status = status as any;
    } else {
      where.status = 'ACTIVE';
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { productType: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;
    if (isFeatured !== undefined) where.isFeatured = isFeatured;

    if (tags) {
      const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
      if (tagList.length > 0) where.tags = { hasSome: tagList };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.variants = {
        some: {
          price: {
            ...(minPrice !== undefined && { gte: minPrice }),
            ...(maxPrice !== undefined && { lte: maxPrice }),
          },
        },
      };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: this.getSortStrategy(sort),
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          images: {
            orderBy: { position: 'asc' },
            take: 5,
          },
          variants: {
            orderBy: { position: 'asc' },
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
            orderBy: { position: 'asc' },
            include: {
              values: {
                orderBy: { position: 'asc' },
              },
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const mappedProducts = products.map(product => {
      const prices = product.variants.map(v => Number(v.price));
      const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;

      return {
        ...product,
        featuredImage: product.images[0] || null,
        priceRange: {
          minVariantPrice: {
            amount: lowestPrice.toString(),
            currencyCode: product.currencyCode || 'VND',
          },
        },
      };
    });

    const counts = userRole === 'ADMIN' || userRole === 'STAFF'
      ? await this.getStatusCounts()
      : null;

    const totalPages = Math.ceil(total / limit);
    const result: any = {
      data: mappedProducts,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };

    if (counts) result.counts = counts;
    return result;
  }

  async findOneByHandle(handle: string) {
    const product = await this.prisma.product.findFirst({
      where: { handle, status: 'ACTIVE', availableForSale: true },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        images: {
          orderBy: { position: 'asc' },
        },
        variants: {
          orderBy: { position: 'asc' },
          include: {
            images: {
              orderBy: { position: 'asc' },
            },
          },
        },
        options: {
          orderBy: { position: 'asc' },
          include: {
            values: {
              orderBy: { position: 'asc' },
            },
          },
        },
        reviews: {
          where: { status: 'APPROVED' },
          select: { rating: true },
        },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // Admin/detail lookup by id intentionally does not filter status.
  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        images: {
          orderBy: { position: 'asc' },
        },
        variants: {
          orderBy: { position: 'asc' },
          include: {
            images: {
              orderBy: { position: 'asc' },
            },
          },
        },
        options: {
          orderBy: { position: 'asc' },
          include: {
            values: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto) {
    const { images, options, variants, tags, categoryId, ...rest } = dto;

    return this.prisma.product.create({
      data: {
        title: rest.title,
        handle: rest.handle,
        description: rest.description,
        descriptionHtml: rest.descriptionHtml,
        productType: rest.productType,
        vendor: rest.vendor,
        status: rest.status,
        availableForSale: rest.availableForSale,
        isFeatured: rest.isFeatured,
        seoTitle: rest.seoTitle,
        seoDescription: rest.seoDescription,
        tags: tags || [],
        category: categoryId ? { connect: { id: categoryId } } : undefined,
        images: images ? {
          create: images.map(img => ({ ...img })),
        } : undefined,
        options: options ? {
          create: options.map(opt => ({
            name: opt.name,
            position: opt.position || 0,
            values: {
              create: opt.values.map((val, idx) => ({
                name: val,
                position: idx,
              })),
            },
          })),
        } : undefined,
        variants: variants ? {
          create: variants.map(v => ({
            ...v,
            selectedOptions: v.selectedOptions || [],
          })),
        } : undefined,
      },
      include: {
        images: true,
        variants: true,
        options: {
          include: { values: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateProductDto) {
    const { images, options, variants, tags, categoryId, ...rest } = dto;

    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });

    if (!existingProduct) throw new NotFoundException(`Product with ID ${id} not found`);

    const imagesToDelete = images
      ? existingProduct.images.filter(img => !images.map(newImage => newImage.url).includes(img.url))
      : [];

    if (variants && Array.isArray(variants)) {
      this.validateIncomingVariantSkus(variants);
    }

    const updatedProduct = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          title: rest.title,
          handle: rest.handle,
          description: rest.description,
          descriptionHtml: rest.descriptionHtml,
          productType: rest.productType,
          vendor: rest.vendor,
          status: rest.status,
          availableForSale: rest.availableForSale,
          isFeatured: rest.isFeatured,
          seoTitle: rest.seoTitle,
          seoDescription: rest.seoDescription,
          tags: tags || undefined,
          category: categoryId ? { connect: { id: categoryId } } : undefined,
          images: images ? {
            deleteMany: {},
            create: images.map(img => ({ ...img })),
          } : undefined,
        },
        include: { images: true, variants: true, options: { include: { values: true } } },
      });

      if (variants && Array.isArray(variants)) {
        await this.assertVariantSkusAvailable(tx, variants);
        await this.syncVariants(tx, id, existingProduct.variants, variants);
      }

      return updated;
    });

    if (imagesToDelete.length > 0) {
      await Promise.allSettled(imagesToDelete.map(img => this.storageService.deleteFile(img.url)));
    }

    return updatedProduct;
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!product) throw new NotFoundException(`Product with ID ${id} not found`);

    const orderItemCount = await this.prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      return this.prisma.product.update({
        where: { id },
        data: { status: 'ARCHIVED', availableForSale: false },
      });
    }

    const deletedProduct = await this.prisma.product.delete({ where: { id } });

    if (product.images && product.images.length > 0) {
      await Promise.allSettled(product.images.map(img => this.storageService.deleteFile(img.url)));
    }

    return deletedProduct;
  }

  async getVariants(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          orderBy: { position: 'asc' },
          include: { images: true },
        },
      },
    });

    if (!product) throw new NotFoundException('Product not found');
    return product.variants;
  }

  async updateVariants(productId: string, variants: any[]) {
    if (!Array.isArray(variants)) {
      throw new BadRequestException('Variants payload must be an array');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });

    if (!product) throw new NotFoundException('Product not found');

    this.validateIncomingVariantSkus(variants);

    return this.prisma.$transaction(async (tx) => {
      await this.assertVariantSkusAvailable(tx, variants);
      return this.syncVariants(tx, productId, product.variants, variants);
    });
  }

  private validateIncomingVariantSkus(variants: any[]) {
    const incomingSkus = variants
      .map(v => v.sku?.trim())
      .filter((sku): sku is string => !!sku);

    const uniqueSkus = new Set(incomingSkus);
    if (incomingSkus.length !== uniqueSkus.size) {
      throw new BadRequestException('Duplicate SKUs are not allowed within the same product');
    }
  }

  private async assertVariantSkusAvailable(tx: Prisma.TransactionClient, variants: any[]) {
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

  private async syncVariants(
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

  private async getStatusCounts() {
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

  private getSortStrategy(sort: ProductSortType): Prisma.ProductOrderByWithRelationInput {
    switch (sort) {
      case ProductSortType.TITLE_ASC:
        return { title: 'asc' };
      case ProductSortType.TITLE_DESC:
        return { title: 'desc' };
      case ProductSortType.CREATED_ASC:
        return { createdAt: 'asc' };
      case ProductSortType.UPDATED_DESC:
        return { updatedAt: 'desc' };
      case ProductSortType.CREATED_DESC:
      default:
        return { createdAt: 'desc' };
    }
  }
}
