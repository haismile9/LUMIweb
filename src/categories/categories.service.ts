import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CategoryQueryDto } from './dto/category-query.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/create-category.dto';
import { Prisma } from '@prisma/client';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class CategoriesService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Lấy danh sách danh mục
   */
  async findAll(query: CategoryQueryDto, userRole?: string) {
    const { includeHidden, parentId, level, flat } = query;
    const isAdmin = userRole === 'ADMIN' || userRole === 'STAFF';

    const where: Prisma.CategoryWhereInput = {};
    if (!isAdmin || !includeHidden) {
      where.isVisible = true;
    }

    if (level !== undefined) {
      where.level = level;
    }

    if (parentId !== undefined) {
      where.parentId = parentId === 'null' ? null : parentId;
    }

    const categories = await this.prisma.category.findMany({
      where,
      orderBy: [
        { level: 'asc' },
        { position: 'asc' },
      ],
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (flat) {
      return { data: categories };
    }

    // Xây dựng cấu trúc cây
    return { data: this.buildTree(categories, parentId === 'null' ? null : (parentId || null)) };
  }

  /**
   * Lấy chi tiết danh mục theo Slug
   */
  async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        parent: {
          select: { id: true, name: true, slug: true },
        },
        children: {
          where: { isVisible: true },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Danh mục không tồn tại');
    }

    // Lấy Breadcrumbs
    const breadcrumbs = await this.getBreadcrumbs(category.id);
    const productCount = await this.prisma.product.count({
      where: { categoryId: category.id },
    });

    return {
      ...category,
      breadcrumbs,
      productCount,
    };
  }

  async findById(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        children: { orderBy: { position: 'asc' } },
        _count: { select: { products: true } },
      },
    });

    if (!category) {
      throw new NotFoundException('Danh má»¥c khÃ´ng tá»“n táº¡i');
    }

    return category;
  }

  async reorder(categories: Array<{ id: string; position: number }>) {
    const updates = categories.map((category) =>
      this.prisma.category.update({
        where: { id: category.id },
        data: { position: category.position },
      }),
    );

    const data = await this.prisma.$transaction(updates);
    return { data };
  }

  /**
   * Tạo danh mục mới
   */
  async create(dto: CreateCategoryDto) {
    const { image, ...data } = dto;
    try {
      return await this.prisma.category.create({
        data: {
          ...data,
          imageUrl: image,
          level: data.parentId ? undefined : 0, 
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
   * Cập nhật danh mục
   */
  async update(id: string, dto: UpdateCategoryDto) {
    const { image, ...data } = dto;

    // Nếu có ảnh mới, có thể xóa ảnh cũ (optional tùy logic business)
    if (image) {
      const oldCategory = await this.prisma.category.findUnique({ where: { id } });
      if (oldCategory?.imageUrl && oldCategory.imageUrl !== image) {
        await this.storageService.deleteFile(oldCategory.imageUrl);
      }
    }

    try {
      return await this.prisma.category.update({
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
   * Xóa danh mục
   */
  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    // Xóa ảnh trên MinIO nếu có
    if (category.imageUrl) {
      await this.storageService.deleteFile(category.imageUrl);
    }

    return this.prisma.category.delete({
      where: { id },
    });
  }

  /**
   * Helper: Dựng cấu trúc cây từ mảng phẳng
   */
  private buildTree(categories: any[], parentId: string | null = null) {
    return categories
      .filter(cat => cat.parentId === parentId)
      .map(cat => ({
        ...cat,
        children: this.buildTree(categories, cat.id),
      }));
  }

  /**
   * Helper: Lấy đường dẫn Breadcrumbs
   */
  private async getBreadcrumbs(categoryId: string) {
    const breadcrumbs: Array<{ id: string; name: string; slug: string }> = [];
    let currentId: string | null = categoryId;

    while (currentId) {
      const cat: any = await this.prisma.category.findUnique({
        where: { id: currentId },
        select: { id: true, name: true, slug: true, parentId: true },
      });

      if (!cat) break;

      breadcrumbs.unshift({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
      });

      currentId = cat.parentId;
    }

    return breadcrumbs;
  }
}
