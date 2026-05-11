import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto, UpdateCartItemDto, MergeCartDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  private readonly CART_PREFIX = 'cart';
  private readonly CART_TTL = 7 * 24 * 60 * 60; // 7 ngày
  private readonly UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  constructor(
    private readonly prisma: PrismaService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  /**
   * Lấy hoặc tạo giỏ hàng
   */
  async getOrCreateCart(userId?: string, sessionId?: string, cartId?: string) {
    let cart: any = null;

    // 1. Tìm giỏ hàng hiện có
    if (cartId) {
      cart = await this.getCartByIdentifier('cartId', cartId);
    } else if (userId) {
      cart = await this.getCartByIdentifier('userId', userId);
    } else if (sessionId) {
      cart = await this.getCartByIdentifier('sessionId', sessionId);
    }

    // 2. Kiểm tra quyền truy cập (nếu giỏ hàng thuộc về user khác)
    if (cart && cart.userId && userId && cart.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    }

    // 3. Nếu chưa có, tạo mới
    if (!cart) {
      cart = await this.createCart({ userId, sessionId });
    }

    return { success: true, data: cart };
  }

  /**
   * Thêm sản phẩm vào giỏ hàng
   */
  async addCartItem(cartId: string, dto: AddToCartDto, userId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không hợp lệ');
    const { productId, variantId, quantity } = dto;

    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) throw new NotFoundException('Giỏ hàng không tồn tại');
    if (cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Forbidden');

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant || variant.productId !== productId) {
      throw new BadRequestException('Sản phẩm hoặc biến thể không hợp lệ');
    }

    if (variant.inventoryQuantity < quantity) {
      throw new BadRequestException(`Không đủ tồn kho. Còn lại: ${variant.inventoryQuantity}`);
    }

    const existingItem = await this.prisma.cartItem.findFirst({
      where: { cartId, variantId },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (variant.inventoryQuantity < newQty) {
        throw new BadRequestException(`Sản phẩm ${variant.title} không đủ tồn kho. Còn lại: ${variant.inventoryQuantity}`);
      }
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId,
          productId,
          variantId,
          quantity,
          price: variant.price,
        },
      });
    }

    const updatedCart = await this.prisma.cart.update({
      where: { id: cartId },
      data: { updatedAt: new Date() },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Cập nhật số lượng item
   */
  async updateCartItem(cartId: string, itemId: string, dto: UpdateCartItemDto, userId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new NotFoundException('Giỏ hàng không tồn tại');
    const { quantity } = dto;

    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart) throw new NotFoundException('Giỏ hàng không tồn tại');
    if (cart.userId && userId && cart.userId !== userId) throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');

    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      const item = await this.prisma.cartItem.findUnique({
        where: { id: itemId },
        include: { variant: true },
      });
      if (!item) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ');

      if (item.variant.inventoryQuantity < quantity) {
        throw new BadRequestException('Không đủ tồn kho');
      }

      await this.prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    const updatedCart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Xóa item khỏi giỏ
   */
  async removeCartItem(cartId: string, itemId: string, userId?: string) {
    if (!this.UUID_REGEX.test(cartId)) throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    const cart = await this.prisma.cart.findUnique({ where: { id: cartId } });
    if (!cart || (cart.userId && userId && cart.userId !== userId)) {
      throw new ForbiddenException('Bạn không có quyền truy cập giỏ hàng này');
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });

    const updatedCart = await this.prisma.cart.findUnique({
      where: { id: cartId },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(updatedCart);
    return { success: true, data: formattedCart };
  }

  /**
   * Gộp giỏ hàng (Guest -> User)
   */
  async mergeCarts(userId: string, dto: MergeCartDto) {
    const { sessionCartId } = dto;
    
    // Tìm giỏ hàng session (có thể bằng ID hoặc SessionId)
    const sessionCart = await this.prisma.cart.findFirst({
      where: {
        OR: [
          { id: sessionCartId },
          { sessionId: sessionCartId }
        ]
      },
      include: { items: true },
    });

    if (!sessionCart) {
      // Nếu không tìm thấy giỏ hàng session, có thể nó đã bị xóa hoặc hết hạn.
      // Chúng ta trả về success vì không có gì để gộp, tránh gây lỗi lúc login.
      return { success: true, message: 'No session cart found to merge' };
    }

    // Nếu giỏ hàng này đã thuộc về user này rồi thì không cần gộp
    if (sessionCart.userId === userId) {
      return { success: true, message: 'Cart already belongs to the user' };
    }

    // Nếu giỏ hàng đã thuộc về user KHÁC, không cho phép gộp (bảo mật)
    if (sessionCart.userId && sessionCart.userId !== userId) {
      throw new ForbiddenException('Không thể gộp giỏ hàng của người dùng khác');
    }

    let userCart = await this.prisma.cart.findFirst({
      where: { userId },
    });

    if (!userCart) {
      userCart = await this.prisma.cart.create({ data: { userId } });
    }

    for (const item of sessionCart.items) {
      // Tìm biến thể để kiểm tra tồn kho (Bug #5)
      const variant = await this.prisma.productVariant.findUnique({
        where: { id: item.variantId },
      });

      const existingItem = await this.prisma.cartItem.findFirst({
        where: { cartId: userCart.id, variantId: item.variantId },
      });

      if (existingItem) {
        const newQty = existingItem.quantity + item.quantity;
        if (variant && variant.inventoryQuantity < newQty) {
          throw new BadRequestException(`Sản phẩm ${variant.title} không đủ tồn kho để gộp. Còn lại: ${variant.inventoryQuantity}`);
        }
        await this.prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQty },
        });
      } else {
        if (variant && variant.inventoryQuantity < item.quantity) {
          throw new BadRequestException(`Sản phẩm ${variant.title} không đủ tồn kho để gộp. Còn lại: ${variant.inventoryQuantity}`);
        }
        await this.prisma.cartItem.update({
          where: { id: item.id },
          data: { cartId: userCart.id },
        });
      }
    }

    // Bug #1 & #2 Fix: Xóa giỏ hàng session bằng ID chuẩn và invalidate Redis
    await this.prisma.cart.delete({ where: { id: sessionCart.id } });

    await this.redis.del(`${this.CART_PREFIX}:cartId:${sessionCart.id}`);
    if (sessionCart.sessionId) {
      await this.redis.del(`${this.CART_PREFIX}:sessionId:${sessionCart.sessionId}`);
    }

    const mergedCart = await this.prisma.cart.findUnique({
      where: { id: userCart.id },
      include: this.getCartInclude(),
    });

    const formattedCart = await this.syncToRedis(mergedCart);
    return { success: true, data: formattedCart };
  }

  // --- Helpers ---

  private async getCartByIdentifier(type: 'cartId' | 'userId' | 'sessionId', value: string) {
    const redisKey = `${this.CART_PREFIX}:${type}:${value}`;
    
    const cached = await this.redis.get(redisKey);
    if (cached) return JSON.parse(cached);

    if (type === 'cartId' && !this.UUID_REGEX.test(value)) {
      return null;
    }

    const where = type === 'cartId' ? { id: value } : { [type]: value };
    const dbCart = await this.prisma.cart.findFirst({
      where,
      include: this.getCartInclude(),
    });

    if (dbCart) {
      return this.syncToRedis(dbCart);
    }
    return null;
  }

  private async createCart(data: { userId?: string; sessionId?: string }) {
    const dbCart = await this.prisma.cart.create({
      data,
      include: this.getCartInclude(),
    });
    return this.syncToRedis(dbCart);
  }

  private async syncToRedis(dbCart: any) {
    const formatted = this.formatCart(dbCart);
    const keys = [`${this.CART_PREFIX}:cartId:${dbCart.id}`];
    
    if (dbCart.userId) keys.push(`${this.CART_PREFIX}:userId:${dbCart.userId}`);
    if (dbCart.sessionId) keys.push(`${this.CART_PREFIX}:sessionId:${dbCart.sessionId}`);

    for (const key of keys) {
      await this.redis.setex(key, this.CART_TTL, JSON.stringify(formatted));
    }
    return formatted;
  }

  private formatCart(dbCart: any) {
    if (!dbCart) return null;
    
    const totalItems = dbCart.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const totalPrice = dbCart.items.reduce((sum: number, item: any) => sum + (Number(item.price) * item.quantity), 0);

    return {
      ...dbCart,
      totalItems,
      totalPrice: Number(totalPrice.toFixed(2)),
      items: dbCart.items.map((item: any) => ({
        ...item,
        price: Number(item.price),
      })),
    };
  }

  private getCartInclude(): any {
    return {
      items: {
        include: {
          product: {
            include: {
              images: {
                take: 1,
                orderBy: { position: 'asc' },
              },
            },
          },
          variant: true,
        },
      },
    };
  }
}
