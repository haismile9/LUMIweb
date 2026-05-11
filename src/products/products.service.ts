import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProductQueryDto, ProductSortType } from './dto/product-query.dto';
import { CreateProductDto, UpdateProductDto } from './dto/create-product.dto';
import { Prisma } from '@prisma/client';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Lấy danh sách sản phẩm với các bộ lọc
   */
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
      status 
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    // 1. Phân quyền trạng thái
    if (userRole === 'ADMIN' || userRole === 'STAFF') {
      if (status) {
        where.status = status as any;
      }
    } else {
      where.status = 'ACTIVE';
    }

    // 2. Tìm kiếm (Search)
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { productType: { contains: q, mode: 'insensitive' } },
      ];
    }

    // 3. Lọc theo danh mục
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // 4. Lọc sản phẩm nổi bật
    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured;
    }

    // 5. Lọc theo Tags
    if (tags) {
      const tagList = tags.split(',').map(t => t.trim());
      where.tags = { hasSome: tagList };
    }

    // 6. Lọc theo giá (thông qua variants)
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.variants = {
        some: {
          price: {
            gte: minPrice || 0,
            lte: maxPrice || 999999999,
          },
        },
      };
    }

    // 7. Thực thi truy vấn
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
            take: 10,
            select: {
              id: true,
              title: true,
              price: true,
              compareAtPrice: true,
              availableForSale: true,
              inventoryQuantity: true,
              selectedOptions: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    // 8. Transform data for frontend
    const mappedProducts = products.map(product => {
      // Find min price from variants
      const prices = product.variants.map(v => Number(v.price));
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      
      return {
        ...product,
        featuredImage: product.images[0] || null,
        priceRange: {
          minVariantPrice: {
            amount: minPrice.toString(),
            currencyCode: product.currencyCode || 'VND'
          }
        }
      };
    });

    // 8. Lấy số lượng thống kê cho Admin
    let counts: any = null;
    if (userRole === 'ADMIN' || userRole === 'STAFF') {
      const [active, draft, archived] = await Promise.all([
        this.prisma.product.count({ where: { status: 'ACTIVE' } }),
        this.prisma.product.count({ where: { status: 'DRAFT' } }),
        this.prisma.product.count({ where: { status: 'ARCHIVED' } }),
      ]);
      counts = { active, draft, archived };
    }

    const result: any = {
      data: mappedProducts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };

    if (counts) {
      result.counts = counts;
    }

    return result;
  }

  /**
   * Lấy chi tiết sản phẩm theo Handle (Slug)
   */
  async findOneByHandle(handle: string) {
    const product = await this.prisma.product.findUnique({
      where: { handle },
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

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    return product;
  }

  /**
   * Tạo sản phẩm mới
   */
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
          create: images.map(img => ({ ...img }))
        } : undefined,
        options: options ? {
          create: options.map(opt => ({
            name: opt.name,
            position: opt.position || 0,
            values: {
              create: opt.values.map((val, idx) => ({
                name: val,
                position: idx
              }))
            }
          }))
        } : undefined,
        variants: variants ? {
          create: variants.map(v => ({
            ...v,
            selectedOptions: v.selectedOptions || []
          }))
        } : undefined
      },
      include: {
        images: true,
        variants: true,
        options: {
          include: { values: true }
        }
      },
    });
  }

  /**
   * Cập nhật sản phẩm
   */
  async update(id: string, dto: UpdateProductDto) {
    const { images, options, variants, tags, categoryId, ...rest } = dto;

    // 1. Tìm sản phẩm hiện tại để lấy danh sách ảnh cũ
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!existingProduct) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // 2. Xử lý đồng bộ ảnh trên MinIO
    if (images) {
      const newUrls = images.map(img => img.url);
      const imagesToDelete = existingProduct.images.filter(img => !newUrls.includes(img.url));
      
      // Xóa ảnh vật lý trên MinIO
      if (imagesToDelete.length > 0) {
        await Promise.all(imagesToDelete.map(img => this.storageService.deleteFile(img.url)));
      }
    }

    // 3. Thực hiện update (Transaction để đảm bảo tính nhất quán)
    return this.prisma.product.update({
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
          deleteMany: {}, // Xóa tất cả relation cũ trong DB
          create: images.map(img => ({ ...img })) // Tạo mới từ DTO
        } : undefined,
      },
      include: {
        images: true,
        variants: true,
        options: {
          include: { values: true }
        }
      },
    });
  }

  /**
   * Xóa sản phẩm
   */
  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Xóa tất cả ảnh trên MinIO
    if (product.images && product.images.length > 0) {
      const deletePromises = product.images.map(img => this.storageService.deleteFile(img.url));
      await Promise.all(deletePromises);
    }

    return this.prisma.product.delete({
      where: { id },
    });
  }

  /**
   * Chiến lược sắp xếp
   */
  private getSortStrategy(sort: ProductSortType): Prisma.ProductOrderByWithRelationInput {
    switch (sort) {
      case ProductSortType.TITLE_ASC:
        return { title: 'asc' };
      case ProductSortType.TITLE_DESC:
        return { title: 'desc' };
      case ProductSortType.CREATED_ASC:
        return { createdAt: 'asc' };
      case ProductSortType.CREATED_DESC:
      default:
        return { createdAt: 'desc' };
    }
  }
}
