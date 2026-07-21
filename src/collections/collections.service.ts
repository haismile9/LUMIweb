import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { CollectionsRepository } from './repositories/collections.repository';
import { CollectionsMapper } from './mappers/collections.mapper';
import { CollectionQueryDto, CollectionProductsQueryDto, CollectionSortType } from './dto/collection-query.dto';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/create-collection.dto';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class CollectionsService {
  constructor(
    private collectionsRepository: CollectionsRepository,
    private collectionsMapper: CollectionsMapper,
    private storageService: StorageService,
  ) {}

  /**
   * Lấy danh sách tất cả các bộ sưu tập
   */
  async getAllCollections(query: CollectionQueryDto, userRole?: string) {
    const isAdmin = userRole === 'ADMIN' || userRole === 'STAFF';
    const { isFeatured, isVisible = true } = query;

    const collections = await this.collectionsRepository.findMany({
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
        const productCount = await this.collectionsRepository.countProducts(collection.id);
        return this.collectionsMapper.formatCollection(collection, productCount);
      }),
    );

    return { data };
  }

  /**
   * Lấy chi tiết một bộ sưu tập theo handle
   */
  async getCollectionByHandle(handle: string) {
    const collection = await this.collectionsRepository.findUnique({
      where: { handle },
    });

    if (!collection) {
      throw new NotFoundException(`Collection with handle '${handle}' not found`);
    }

    const productCount = await this.collectionsRepository.countProducts(collection.id);
    return this.collectionsMapper.formatCollection(collection, productCount);
  }

  async getCollectionById(id: string) {
    const collection = await this.collectionsRepository.findUnique({
      where: { id },
      include: {
        products: {
          orderBy: { position: 'asc' },
          include: {
            product: {
              include: {
                images: { take: 1, orderBy: { position: 'asc' } },
                variants: { take: 1, orderBy: { position: 'asc' } },
              },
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
    const data = await this.collectionsRepository.upsertCollectionProducts(id, productIds);
    return { data };
  }

  async removeProducts(id: string, productIds: string[]) {
    await this.collectionsRepository.deleteCollectionProducts(id, productIds);
    return { success: true };
  }

  /**
   * Lấy danh sách sản phẩm thuộc một bộ sưu tập
   */
  async getCollectionProducts(handle: string, query: CollectionProductsQueryDto) {
    const { page = 1, limit = 20, sort = CollectionSortType.COLLECTION_DEFAULT } = query;
    const skip = (page - 1) * limit;

    const collection = await this.collectionsRepository.findUnique({
      where: { handle },
    });

    if (!collection) {
      throw new NotFoundException(`Collection with handle '${handle}' not found`);
    }

    const sortStrategy = this.collectionsMapper.getSortStrategy(sort);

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

    let collectionProducts;
    let total;

    if (isPriceSort) {
      const order = sort === CollectionSortType.PRICE_ASC ? 'ASC' : 'DESC';
      const productIds = await this.collectionsRepository.getSortedProductIdsByPrice(collection.id, order, limit, skip);
      
      // Lấy toàn bộ collection products tương ứng với các product IDs đã sắp xếp
      const unorderedProducts = await this.collectionsRepository.findManyCollectionProducts({
        where: { collectionId: collection.id, productId: { in: productIds } },
        include,
      });

      // Maintain sorted order based on IDs returned by Raw Query
      collectionProducts = productIds.map(id => unorderedProducts.find(p => p.productId === id)).filter(Boolean);
      total = await this.collectionsRepository.countCollectionProducts({ where });
    } else {
      [collectionProducts, total] = await Promise.all([
        this.collectionsRepository.findManyCollectionProducts({
          where,
          skip, 
          take: limit, 
          orderBy: sortStrategy,
          include,
        }),
        this.collectionsRepository.countCollectionProducts({ where }),
      ]);
    }

    const products = collectionProducts.map(cp => this.collectionsMapper.formatProduct((cp as any).product));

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

  /**
   * Tạo bộ sưu tập mới
   */
  async create(dto: CreateCollectionDto) {
    const { image, ...data } = dto;
    try {
      return await this.collectionsRepository.create({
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
      const oldCollection = await this.collectionsRepository.findUnique({ where: { id } });
      if (oldCollection?.imageUrl && oldCollection.imageUrl !== image) {
        await this.storageService.deleteFile(oldCollection.imageUrl);
      }
    }

    try {
      return await this.collectionsRepository.update({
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
    const collection = await this.collectionsRepository.findUnique({ where: { id } });
    if (collection?.imageUrl) {
      await this.storageService.deleteFile(collection.imageUrl);
    }

    return this.collectionsRepository.delete({
      where: { id },
    });
  }
}
