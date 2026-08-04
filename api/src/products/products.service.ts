import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { ProductQueryDto, ProductSortType } from './dto/product-query.dto';
import { ProductRepository } from './repositories/products.repository';
import { VariantRepository } from './repositories/variants.repository';
import { ProductMapper } from './mappers/products.mapper';

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
    private productRepository: ProductRepository,
    private variantRepository: VariantRepository,
    private productMapper: ProductMapper,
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

    let products: any[];
    let total: number;

    if (sort === ProductSortType.PRICE_ASC || sort === ProductSortType.PRICE_DESC) {
      const sortDir = sort === ProductSortType.PRICE_ASC ? 'asc' : 'desc';
      const [p, count] = await Promise.all([
        this.productRepository.findManySortedByPrice(where, skip, limit, sortDir),
        this.productRepository.count(where),
      ]);
      products = p;
      total = count;
    } else {
      const [p, t] = await Promise.all([
        this.productRepository.findManyWithPagination(where, skip, limit, this.getSortStrategy(sort)),
        this.productRepository.count(where),
      ]);
      products = p;
      total = t;
    }

    const mappedProducts = this.productMapper.toProductListResponse(products);

    const counts = userRole === 'ADMIN' || userRole === 'STAFF'
      ? await this.productRepository.getStatusCounts()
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
    const product = await this.productRepository.findOneByHandle(handle);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findOne(id: string) {
    const product = await this.productRepository.findOneById(id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto) {
    const { images, options, variants, tags, categoryId, ...rest } = dto;

    try {
      return await this.productRepository.create({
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
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('Đường dẫn (handle) này đã được sử dụng. Vui lòng chọn đường dẫn khác.');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    const { images, options, variants, tags, categoryId, ...rest } = dto;

    const existingProduct = await this.productRepository.findByIdWithImagesAndVariants(id);
    if (!existingProduct) throw new NotFoundException(`Product with ID ${id} not found`);

    const imagesToDelete = images
      ? existingProduct.images.filter(img => !images.map(newImage => newImage.url).includes(img.url))
      : [];

    if (variants && Array.isArray(variants)) {
      this.validateIncomingVariantSkus(variants);
    }

    const updatedProduct = await this.prisma.$transaction(async (tx) => {
      const updated = await this.productRepository.updateProductWithTransaction(id, {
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
          options: options ? {
            deleteMany: {},
            create: options.map((opt) => ({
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
        }, tx);

      if (variants && Array.isArray(variants)) {
        await this.variantRepository.assertVariantSkusAvailable(tx, variants);
        await this.variantRepository.syncVariants(tx, id, existingProduct.variants, variants);
      }

      return updated;
    });

    if (imagesToDelete.length > 0) {
      await Promise.allSettled(imagesToDelete.map(img => this.storageService.deleteFile(img.url)));
    }

    return updatedProduct;
  }

  async remove(id: string) {
    const product = await this.productRepository.findByIdWithImagesAndVariants(id);
    if (!product) throw new NotFoundException(`Product with ID ${id} not found`);

    const orderItemCount = await this.productRepository.getOrderCountForProduct(id);
    if (orderItemCount > 0) {
      return this.productRepository.archiveProduct(id);
    }

    const deletedProduct = await this.productRepository.deleteProduct(id);

    if (product.images && product.images.length > 0) {
      await Promise.allSettled(product.images.map(img => this.storageService.deleteFile(img.url)));
    }

    return deletedProduct;
  }

  async getVariants(productId: string) {
    const product = await this.variantRepository.getVariantsByProductId(productId);
    if (!product) throw new NotFoundException('Product not found');
    return product.variants;
  }

  async updateVariants(productId: string, variants: any[]) {
    if (!Array.isArray(variants)) {
      throw new BadRequestException('Variants payload must be an array');
    }

    const product = await this.variantRepository.getProductWithVariants(productId);
    if (!product) throw new NotFoundException('Product not found');

    this.validateIncomingVariantSkus(variants);

    return this.prisma.$transaction(async (tx) => {
      await this.variantRepository.assertVariantSkusAvailable(tx, variants);
      return this.variantRepository.syncVariants(tx, productId, product.variants, variants);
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
