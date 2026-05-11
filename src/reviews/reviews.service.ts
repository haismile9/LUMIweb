import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ModerateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { ReviewStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Khách hàng tạo đánh giá mới
   */
  async create(userId: string, dto: CreateReviewDto) {
    const { productId, rating, title, content, images } = dto;

    // 1. Check if product exists
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Sản phẩm không tồn tại');

    // 2. Check if user already reviewed this product
    const existingReview = await this.prisma.review.findFirst({
      where: { userId, productId },
    });
    if (existingReview) {
      throw new BadRequestException('Bạn đã đánh giá sản phẩm này rồi');
    }

    // 3. Check if user has purchased the product to set "verified"
    const hasPurchased = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: 'DELIVERED', // Only delivered orders count for verified purchase
        },
      },
    });

    // 4. Create review
    return this.prisma.review.create({
      data: {
        userId,
        productId,
        rating,
        title,
        content,
        images: images || [],
        verified: !!hasPurchased,
        status: ReviewStatus.PENDING, // Auto-approve can be added later
      },
      include: {
        user: {
          select: { name: true, avatar: true },
        },
      },
    });
  }

  /**
   * Lấy danh sách đánh giá của 1 sản phẩm (Public)
   */
  async getPublicByProduct(productId: string, query: { page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 5;
    const skip = (page - 1) * limit;

    const where = {
      productId,
      status: ReviewStatus.APPROVED,
    };

    const [reviews, total, stats] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, avatar: true } },
        },
      }),
      this.prisma.review.count({ where }),
      this.getReviewStats(productId),
    ]);

    return {
      data: reviews,
      stats,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Danh sách đánh giá cho Admin
   */
  async findAll(query: ReviewQueryDto) {
    const { page = 1, limit = 10, status, productId, userId, rating } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;
    if (productId) where.productId = productId;
    if (userId) where.userId = userId;
    if (rating) where.rating = rating;

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true, avatar: true } },
          product: { select: { title: true, images: { take: 1 } } },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin duyệt đánh giá
   */
  async moderate(id: string, dto: ModerateReviewDto) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Đánh giá không tồn tại');

    const updateData: any = { status: dto.status };
    
    if (dto.response !== undefined) {
      updateData.response = dto.response;
      updateData.respondedAt = dto.response ? new Date() : null;
    }

    return this.prisma.review.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Khách hàng vote hữu ích
   */
  async vote(id: string, isHelpful: boolean) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException('Đánh giá không tồn tại');

    return this.prisma.review.update({
      where: { id },
      data: isHelpful 
        ? { helpful: { increment: 1 } }
        : { unhelpful: { increment: 1 } }
    });
  }

  /**
   * Helpers: Lấy thống kê sao cho sản phẩm
   */
  private async getReviewStats(productId: string) {
    const stats = await this.prisma.review.groupBy({
      by: ['rating'],
      where: { productId, status: ReviewStatus.APPROVED },
      _count: { rating: true },
    });

    let totalReviews = 0;
    let totalScore = 0;
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    stats.forEach(stat => {
      const count = stat._count.rating;
      distribution[stat.rating as 1|2|3|4|5] = count;
      totalReviews += count;
      totalScore += stat.rating * count;
    });

    const averageRating = totalReviews > 0 ? (totalScore / totalReviews).toFixed(1) : 0;

    return {
      averageRating: Number(averageRating),
      totalReviews,
      distribution,
    };
  }
}
