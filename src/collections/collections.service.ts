import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CollectionQueryDto, CollectionProductsQueryDto, CollectionSortType } from './dto/collection-query.dto';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/create-collection.dto';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class CollectionsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Lấy danh sách tất cả các bộ sưu tập
   */
  async getAllCollections(query: CollectionQueryDto) {
    const { isFeatured, isVisible = true } = query;

    const collections = await this.prisma.collection.findMany({
      where: {
        isVisible,
        ...(isFeatured !== undefined && { isFeatured }),
      },
      orderBy: [
        { isFeatured: 'desc' },
        { position: 'asc' },
      ],
    });

    const data = await Promise.all(
      collections.map(async (collection) => {
        const productCount = await this.prisma.collectionProduct.count({
          where: { collectionId: collection.id },
        });

        return this.formatCollection(collection, productCount);
      }),
    );

    return { data };
  }

  /**
   * Lấy chi tiết một bộ sưu tập theo handle
   */
  async getCollectionByHandle(handle: string) {
    const collection = await this.prisma.collection.findUnique({
      where: { handle },
    });

    if (!collection) {
      throw new NotFoundException(`Collection with handle '${handle}' not found`);
    }

    const productCount = await this.prisma.collectionProduct.count({
      where: { collectionId: collection.id },
    });

    return this.formatCollection(collection, productCount);
  }

  /**
   * Lấy danh sách sản phẩm thuộc một bộ sưu tập
   */
  async getCollectionProducts(handle: string, query: CollectionProductsQueryDto) {
    const { page = 1, limit = 20, sort = CollectionSortType.COLLECTION_DEFAULT } = query;
    const skip = (page - 1) * limit;

    const collection = await this.prisma.collection.findUnique({
      where: { handle },
    });

    if (!collection) {
      throw new NotFoundException(`Collection with handle '${handle}' not found`);
    }

    const sortStrategy = this.getSortStrategy(sort);

    const [collectionProducts, total] = await Promise.all([
      this.prisma.collectionProduct.findMany({
        where: { collectionId: collection.id },
        skip,
        take: limit,
        orderBy: sortStrategy,
        include: {
          product: {
            include: {
              images: { take: 1, orderBy: { position: 'asc' } },
              variants: { take: 10, orderBy: { position: 'asc' } },
              options: {
                orderBy: { position: 'asc' },
                include: { values: { orderBy: { position: 'asc' } } },
              },
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      this.prisma.collectionProduct.count({
        where: { collectionId: collection.id },
      }),
    ]);

    const products = collectionProducts
      .filter(cp => cp.product?.status === 'ACTIVE' && cp.product?.availableForSale)
      .map(cp => this.formatProduct(cp.product));

    return {
      collection: {
        id: collection.id,
        title: collection.title,
        handle: collection.handle,
      },
      data: products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  // --- Helpers ---

  private formatCollection(collection: any, productCount: number) {
    return {
      ...collection,
      path: `/shop/${collection.handle}`,
      seo: {
        title: collection.seoTitle || collection.title,
        description: collection.seoDescription || collection.description,
      },
      productCount,
    };
  }

  private formatProduct(product: any) {
    const featuredImage = product.images[0] || null;
    const variantPrices = product.variants.map((v: any) => Number(v.price));
    
    const minPrice = variantPrices.length ? Math.min(...variantPrices) : 0;
    const maxPrice = variantPrices.length ? Math.max(...variantPrices) : 0;

    return {
      ...product,
      featuredImage: featuredImage ? {
        url: featuredImage.url,
        altText: featuredImage.altText,
        width: featuredImage.width,
        height: featuredImage.height,
        thumbhash: featuredImage.thumbhash,
      } : null,
      priceRange: {
        minVariantPrice: {
          amount: minPrice.toString(),
          currencyCode: product.currencyCode,
        },
        maxVariantPrice: {
          amount: maxPrice.toString(),
          currencyCode: product.currencyCode,
        },
      },
      seo: {
        title: product.seoTitle || product.title,
        description: product.seoDescription || product.description,
      },
    };
  }

  private getSortStrategy(sort: CollectionSortType) {
    const strategies: Record<CollectionSortType, any> = {
      [CollectionSortType.COLLECTION_DEFAULT]: { position: 'asc' },
      [CollectionSortType.PRICE_ASC]:          { product: { variants: { _count: 'asc' } } },
      [CollectionSortType.PRICE_DESC]:         { product: { variants: { _count: 'desc' } } },
      [CollectionSortType.TITLE_ASC]:          { product: { title: 'asc' } },
      [CollectionSortType.CREATED]:            { addedAt: 'desc' },
    };
    return strategies[sort];
  }

  /**
   * Tạo bộ sưu tập mới
   */
  async create(dto: CreateCollectionDto) {
    const { image, ...data } = dto;
    return this.prisma.collection.create({
      data: {
        ...data,
        imageUrl: image,
      },
    });
  }

  /**
   * Cập nhật bộ sưu tập
   */
  async update(id: string, dto: UpdateCollectionDto) {
    const { image, ...data } = dto;

    if (image) {
      const oldCollection = await this.prisma.collection.findUnique({ where: { id } });
      if (oldCollection?.imageUrl && oldCollection.imageUrl !== image) {
        await this.storageService.deleteFile(oldCollection.imageUrl);
      }
    }

    return this.prisma.collection.update({
      where: { id },
      data: {
        ...data,
        imageUrl: image,
      },
    });
  }

  /**
   * Xóa bộ sưu tập
   */
  async remove(id: string) {
    const collection = await this.prisma.collection.findUnique({ where: { id } });
    if (collection?.imageUrl) {
      await this.storageService.deleteFile(collection.imageUrl);
    }

    return this.prisma.collection.delete({
      where: { id },
    });
  }
}
