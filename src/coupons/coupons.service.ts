import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { CouponQueryDto, ValidateCouponDto } from './dto/coupon.dto';
import { CouponType } from '@prisma/client';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCouponDto) {
    const existing = await this.prisma.coupon.findUnique({
      where: { code: dto.code.toUpperCase() }
    });

    if (existing) {
      throw new BadRequestException('Mã giảm giá đã tồn tại');
    }

    return this.prisma.coupon.create({
      data: {
        ...dto,
        code: dto.code.toUpperCase()
      }
    });
  }

  async findAll(query: CouponQueryDto) {
    const { page = 1, limit = 10, search, isActive } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [coupons, total] = await Promise.all([
      this.prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.coupon.count({ where }),
    ]);

    return {
      data: coupons,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Mã giảm giá không tồn tại');
    return coupon;
  }

  async update(id: string, dto: UpdateCouponDto) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Mã giảm giá không tồn tại');

    if (dto.code && dto.code.toUpperCase() !== coupon.code) {
      const existing = await this.prisma.coupon.findUnique({
        where: { code: dto.code.toUpperCase() }
      });
      if (existing) throw new BadRequestException('Mã giảm giá đã tồn tại');
    }

    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...dto,
        code: dto.code ? dto.code.toUpperCase() : undefined,
      },
    });
  }

  async remove(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) throw new NotFoundException('Mã giảm giá không tồn tại');

    return this.prisma.coupon.delete({ where: { id } });
  }

  /**
   * Validate a coupon and calculate discount if cartId is provided
   */
  async validate(dto: ValidateCouponDto, userId?: string, email?: string) {
    const { code, cartId, cartItems } = dto;
    const couponCode = code.toUpperCase();

    const coupon = await this.prisma.coupon.findUnique({
      where: { code: couponCode }
    });

    if (!coupon) {
      throw new BadRequestException('Mã giảm giá không hợp lệ');
    }

    if (!coupon.isActive) {
      throw new BadRequestException('Mã giảm giá đã ngừng hoạt động');
    }

    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      throw new BadRequestException('Mã giảm giá chưa đến thời gian áp dụng');
    }

    if (coupon.endDate && new Date(coupon.endDate) < now) {
      throw new BadRequestException('Mã giảm giá đã hết hạn');
    }

    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng');
    }

    // Check per-user limit
    if (coupon.usageLimitPerUser) {
      if (!userId && !email) {
        throw new BadRequestException('Vui lòng đăng nhập để sử dụng mã này');
      }

      const whereClause: any = { couponId: coupon.id };
      if (userId) whereClause.userId = userId;
      else if (email) whereClause.email = email;

      const userUsages = await this.prisma.couponUsage.count({
        where: whereClause
      });

      if (userUsages >= coupon.usageLimitPerUser) {
        throw new BadRequestException('Bạn đã vượt quá số lần sử dụng mã này');
      }
    }

    // Check cart conditions if cartId/cartItems is provided
    let discountAmount = 0;
    let subtotal = dto.subtotal || 0;

    if (cartItems && cartItems.length > 0) {
      subtotal = 0;
      for (const item of cartItems) {
        let isEligible = true;

        if (coupon.applicableProducts?.length > 0) {
          isEligible = coupon.applicableProducts.includes(item.productId);
        }

        if (isEligible && coupon.applicableCategories?.length > 0) {
          if (!item.categoryId || !coupon.applicableCategories.includes(item.categoryId)) {
            isEligible = false;
          }
        }

        if (isEligible) {
          subtotal += Number(item.price) * item.quantity;
        }
      }
    } else if (cartId) {
      subtotal = 0; // Reset to calculate from cart items if cartId is present
      const cart = await this.prisma.cart.findUnique({
        where: { id: cartId },
        include: { items: { include: { product: true } } }
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Giỏ hàng trống');
      }

      // Calculate eligible subtotal
      for (const item of cart.items) {
        let isEligible = true;

        if (coupon.applicableProducts?.length > 0) {
          isEligible = coupon.applicableProducts.includes(item.productId);
        }

        if (isEligible && coupon.applicableCategories?.length > 0) {
          if (!item.product.categoryId || !coupon.applicableCategories.includes(item.product.categoryId)) {
            isEligible = false;
          }
        }

        if (isEligible) {
          subtotal += Number(item.price) * item.quantity;
        }
      }
    }

    if (subtotal === 0) {
      throw new BadRequestException(cartId 
        ? 'Mã giảm giá không áp dụng cho các sản phẩm trong giỏ' 
        : 'Giá trị đơn hàng không hợp lệ');
    }

    if (coupon.minOrderAmount && subtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestException(`Đơn hàng cần đạt tối thiểu ${Number(coupon.minOrderAmount).toLocaleString('vi-VN')}đ để áp dụng mã`);
    }

    // Calculate discount
    if (coupon.type === CouponType.PERCENTAGE) {
      discountAmount = subtotal * (Number(coupon.value) / 100);
      if (coupon.maxDiscountAmount && discountAmount > Number(coupon.maxDiscountAmount)) {
        discountAmount = Number(coupon.maxDiscountAmount);
      }
    } else if (coupon.type === CouponType.FIXED_AMOUNT) {
      discountAmount = Number(coupon.value);
      if (discountAmount > subtotal) {
        discountAmount = subtotal; // Can't discount more than the subtotal
      }
    } else if (coupon.type === CouponType.FREE_SHIPPING) {
      // Handled at checkout level, returning flag
      discountAmount = 0; 
    }

    return {
      isValid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: Number(coupon.value),
        maxDiscountAmount: coupon.maxDiscountAmount ? Number(coupon.maxDiscountAmount) : null,
      },
      discountAmount,
      eligibleSubtotal: subtotal,
      isFreeShipping: coupon.type === CouponType.FREE_SHIPPING
    };
  }
}
