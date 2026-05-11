import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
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
              sku: true,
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
   * Lấy chi tiết sản phẩm theo ID
   */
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

    // 1. Tìm sản phẩm hiện tại
    const existingProduct = await this.prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true },
    });

    if (!existingProduct) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // 2. Xử lý đồng bộ ảnh trên MinIO
    if (images) {
      const newUrls = images.map(img => img.url);
      const imagesToDelete = existingProduct.images.filter(img => !newUrls.includes(img.url));
      
      if (imagesToDelete.length > 0) {
        await Promise.all(imagesToDelete.map(img => this.storageService.deleteFile(img.url)));
      }
    }

    // 3. Kiểm tra SKU (nếu có update variants)
    if (variants && Array.isArray(variants)) {
      const incomingSkus = variants
        .map(v => v.sku?.trim())
        .filter((sku): sku is string => !!sku);
      
      const uniqueSkus = new Set(incomingSkus);
      if (incomingSkus.length !== uniqueSkus.size) {
        throw new BadRequestException('Mã SKU không được trùng lặp trong cùng một sản phẩm');
      }

      if (incomingSkus.length > 0) {
        const incomingIds = variants
          .map(v => v.id)
          .filter((id): id is string => !!id);

        const duplicateSkus = await this.prisma.productVariant.findMany({
          where: {
            sku: { in: incomingSkus },
            id: { notIn: incomingIds }
          },
          select: { sku: true }
        });

        if (duplicateSkus.length > 0) {
          throw new BadRequestException(`Các mã SKU sau đã được sử dụng ở sản phẩm khác: ${duplicateSkus.map(v => v.sku).join(', ')}`);
        }
      }
    }

    // 4. Thực hiện update trong Transaction
    return this.prisma.$transaction(async (tx) => {
      // Cập nhật thông tin cơ bản và ảnh
      const updatedProduct = await tx.product.update({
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
            create: images.map(img => ({ ...img }))
          } : undefined,
        },
        include: { images: true, variants: true, options: { include: { values: true } } }
      });

      // Cập nhật variants (nếu có)
      if (variants && Array.isArray(variants)) {
        const existingVariantIds = existingProduct.variants.map(v => v.id);
        const incomingVariantIds = variants.filter(v => v.id).map(v => v.id);

        // Xóa variant thừa
        const idsToDelete = existingVariantIds.filter(id => !incomingVariantIds.includes(id));
        if (idsToDelete.length > 0) {
          // Chỉ xóa nếu chưa có order
          const inOrders = await tx.orderItem.findMany({
            where: { variantId: { in: idsToDelete } },
            select: { variantId: true }
          });
          const orderVariantIds = inOrders.map(oi => oi.variantId);
          const safeToDelete = idsToDelete.filter(id => !orderVariantIds.includes(id));
          if (safeToDelete.length > 0) {
            await tx.productVariant.deleteMany({ where: { id: { in: safeToDelete } } });
          }
        }

        // Cập nhật hoặc Tạo mới từng variant
        for (const [index, v] of variants.entries()) {
          const variantData = {
            title: v.title,
            sku: (v.sku && typeof v.sku === 'string' && v.sku.trim() !== '') ? v.sku.trim() : null,
            price: v.price,
            compareAtPrice: v.compareAtPrice || null,
            inventoryQuantity: v.inventoryQuantity || 0,
            position: index,
            selectedOptions: v.selectedOptions || []
          };

          if (v.id && existingVariantIds.includes(v.id)) {
            await tx.productVariant.update({ where: { id: v.id }, data: variantData });
          } else {
            await tx.productVariant.create({ data: { ...variantData, productId: id } });
          }
        }
      }

      return updatedProduct;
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
   * Lấy danh sách variant của sản phẩm
   */
  async getVariants(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          orderBy: { position: 'asc' },
          include: { images: true }
        }
      }
    });

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    return product.variants;
  }

  /**
   * Cập nhật danh sách variant của sản phẩm (Sync logic)
   */
  async updateVariants(productId: string, variants: any[]) {
    console.log('Incoming variants for product', productId, ':', JSON.stringify(variants, null, 2));
    
    if (!Array.isArray(variants)) {
      throw new BadRequestException('Dữ liệu variants phải là một mảng');
    }

    // 1. Kiểm tra sản phẩm
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true }
    });

    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    // 2. Kiểm tra trùng SKU trong danh sách gửi lên
    const incomingSkus = variants
      .map(v => v.sku?.trim())
      .filter((sku): sku is string => !!sku);

    const uniqueSkus = new Set(incomingSkus);
    if (incomingSkus.length !== uniqueSkus.size) {
      throw new BadRequestException('Mã SKU không được trùng lặp trong cùng một sản phẩm');
    }

    // 3. Kiểm tra SKU đã tồn tại ở sản phẩm khác chưa
    if (incomingSkus.length > 0) {
      const incomingIds = variants
        .map(v => v.id)
        .filter((id): id is string => !!id);

      const duplicateSkus = await this.prisma.productVariant.findMany({
        where: {
          sku: { in: incomingSkus },
          id: { notIn: incomingIds } // Loại trừ các variant đang được update
        },
        select: { sku: true }
      });

      if (duplicateSkus.length > 0) {
        const existingSkus = duplicateSkus.map(v => v.sku).join(', ');
        throw new BadRequestException(`Các mã SKU sau đã được sử dụng ở sản phẩm khác: ${existingSkus}`);
      }
    }

    const existingIds = product.variants.map(v => v.id);
    const incomingIds = variants.filter(v => v.id).map(v => v.id);

    return this.prisma.$transaction(async (tx) => {
      // 3. Xóa các variant không còn trong danh sách gửi lên
      const idsToDelete = existingIds.filter(id => !incomingIds.includes(id));
      if (idsToDelete.length > 0) {
        const inOrders = await tx.orderItem.findMany({
          where: { variantId: { in: idsToDelete } },
          select: { variantId: true }
        });
        const orderVariantIds = inOrders.map(oi => oi.variantId);
        const safeToDelete = idsToDelete.filter(id => !orderVariantIds.includes(id));

        if (safeToDelete.length > 0) {
          await tx.productVariant.deleteMany({
            where: { id: { in: safeToDelete } }
          });
        }
      }

      // 4. Update hoặc Create từng variant
      const results: any[] = [];
      for (const [index, v] of variants.entries()) {
        const variantData = {
          title: v.title,
          sku: (v.sku && typeof v.sku === 'string' && v.sku.trim() !== '') ? v.sku.trim() : null,
          price: v.price,
          compareAtPrice: v.compareAtPrice || null,
          inventoryQuantity: v.inventoryQuantity || 0,
          position: index,
          selectedOptions: v.selectedOptions || []
        };

        console.log(`Processing variant ${index}:`, JSON.stringify(variantData, null, 2));

        if (v.id && existingIds.includes(v.id)) {
          // Update existing
          const updated = await tx.productVariant.update({
            where: { id: v.id },
            data: variantData
          });
          console.log(`Updated variant ${v.id}, new SKU in DB:`, updated.sku);
          results.push(updated);
        } else {
          // Create new
          const created = await tx.productVariant.create({
            data: {
              ...variantData,
              productId
            }
          });
          console.log(`Created new variant, SKU in DB:`, created.sku);
          results.push(created);
        }
      }

      return results;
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
