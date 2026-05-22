import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async getWishlist(userId: string) {
    const items = await this.prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            images: {
              take: 1,
              orderBy: { position: 'asc' },
            },
            variants: {
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { success: true, data: items };
  }

  async addToWishlist(userId: string, productId: string) {
    // Kiểm tra xem đã có trong wishlist chưa
    const existing = await this.prisma.wishlistItem.findUnique({
      where: {
        userId_productId: { userId, productId },
      },
    });

    if (existing) {
      return { success: true, message: 'Đã có trong danh sách yêu thích' };
    }

    const item = await this.prisma.wishlistItem.create({
      data: { userId, productId },
    });

    return { success: true, data: item };
  }

  async removeFromWishlist(userId: string, productId: string) {
    try {
      await this.prisma.wishlistItem.delete({
        where: {
          userId_productId: { userId, productId },
        },
      });
      return { success: true };
    } catch (e) {
      throw new NotFoundException('Sản phẩm không có trong danh sách yêu thích');
    }
  }

  async checkStatus(userId: string, productId: string) {
    const item = await this.prisma.wishlistItem.findUnique({
      where: {
        userId_productId: { userId, productId },
      },
    });

    return { inWishlist: !!item };
  }

  async clearWishlist(userId: string) {
    await this.prisma.wishlistItem.deleteMany({
      where: { userId },
    });
    return { success: true };
  }
}
