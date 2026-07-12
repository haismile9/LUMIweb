import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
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
  async getAllCollections(query: CollectionQueryDto, userRole?: string) {
    const isAdmin = userRole === 'ADMIN' || userRole === 'STAFF';
    const { isFeatured, isVisible = true } = query;

    const collections = await this.prisma.collection.findMany({
      where: {
        ...(isAdmin ? {} : { isVisible }),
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

  async getCollectionById(id: string) {
    const collection = await this.prisma.collection.findUnique({
      where: { id },
      include: {
        products: {
          orderBy: { position: 'asc' },
          include: {
            product: {
              select: { id: true, title: true, handle: true, status: true },
            },
          },
        },
      },
    });

    if (!collection) {
      throw new NotFoundException(`Collection with ID '${id}' not found`);
    }

    return collection;
  }

  async addProducts(id: string, productIds: string[]) {
    await this.getCollectionById(id);

    const data = await this.prisma.$transaction(
      productIds.map((productId, index) =>
        this.prisma.collectionProduct.upsert({
          where: { collectionId_productId: { collectionId: id, productId } },
          create: { collectionId: id, productId, position: index },
          update: {},
        }),
      ),
    );

    return { data };
  }

  async removeProducts(id: string, productIds: string[]) {
    await this.prisma.collectionProduct.deleteMany({
      where: { collectionId: id, productId: { in: productIds } },
    });

    return { success: true };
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

    const where = {
      collectionId: collection.id,
      product: {
        status: 'ACTIVE' as const,
        availableForSale: true,
      },
    };

    const include = {
      product: {
        include: {
          images: { take: 1, orderBy: { position: 'asc' as const } },
          variants: { take: 10, orderBy: { position: 'asc' as const } },
          options: {
            orderBy: { position: 'asc' as const },
            include: { values: { orderBy: { position: 'asc' as const } } },
          },
          category: { select: { id: true, name: true, slug: true } },
        },
      },
    };

    const isPriceSort = sort === CollectionSortType.PRICE_ASC || sort === CollectionSortType.PRICE_DESC;

    const [collectionProducts, total] = await Promise.all([
      this.prisma.collectionProduct.findMany({
        where,
        ...(isPriceSort ? {} : { skip, take: limit, orderBy: sortStrategy }),
        include,
      }),
      this.prisma.collectionProduct.count({ where }),
    ]);

    const sortedCollectionProducts = isPriceSort
      ? collectionProducts
          .sort((a, b) => {
            const priceA = this.getMinVariantPrice(a.product);
            const priceB = this.getMinVariantPrice(b.product);
            return sort === CollectionSortType.PRICE_ASC ? priceA - priceB : priceB - priceA;
          })
          .slice(skip, skip + limit)
      : collectionProducts;

    const products = sortedCollectionProducts.map(cp => this.formatProduct(cp.product));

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
      [CollectionSortType.PRICE_ASC]:          { position: 'asc' },
      [CollectionSortType.PRICE_DESC]:         { position: 'asc' },
      [CollectionSortType.TITLE_ASC]:          { product: { title: 'asc' } },
      [CollectionSortType.CREATED]:            { addedAt: 'desc' },
    };
    return strategies[sort];
  }

  private getMinVariantPrice(product: any) {
    const prices = product.variants.map((v: any) => Number(v.price));
    return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
  }

  /**
   * Tạo bộ sưu tập mới
   */
  async create(dto: CreateCollectionDto) {
    const { image, ...data } = dto;
    try {
      return await this.prisma.collection.create({
        data: {
          ...data,
          imageUrl: image,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('Đường dẫn (handle) này đã được sử dụng. Vui lòng chọn đường dẫn khác.');
      }
      throw error;
    }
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

    try {
      return await this.prisma.collection.update({
        where: { id },
        data: {
          ...data,
          imageUrl: image,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('Đường dẫn (handle) này đã được sử dụng. Vui lòng chọn đường dẫn khác.');
      }
      throw error;
    }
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
