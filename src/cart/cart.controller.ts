import { Controller, Get, Post, Body, Param, Put, Delete, Query, UsePipes, ValidationPipe, Req, Res } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CartService } from './cart.service';
import { AddToCartDto, UpdateCartItemDto, MergeCartDto, CartQueryDto } from './dto/cart.dto';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { randomUUID } from 'crypto';

@ApiTags('cart')
@Public()
@Controller('cart')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class CartController {
  constructor(private readonly cartService: CartService) {}

  /**
   * Lấy hoặc tạo giỏ hàng hiện tại
   */
  @Get()
  @ApiOperation({ summary: 'Lấy hoặc tạo giỏ hàng hiện tại' })
  async getCart(
    @Query() query: CartQueryDto,
    @GetCurrentUser('id') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    // Ưu tiên session_cart_id từ cookie
    let sessionId = req.cookies['session_cart_id'] || query.sessionId;

    // Bug #3 Fix: Nếu user đã login thì bỏ qua sessionId từ cookie/query
    if (userId) sessionId = undefined;
    
    // If this is a guest request without a session cookie, create one even when
    // the client sends a cartId. The cartId can be stale localStorage data.
    if (!userId && !sessionId) {
      sessionId = randomUUID();
      this.setSessionCookie(res, sessionId);
    }

    // Nếu là guest có sessionId nhưng chưa có cookie hoặc cookie khác giá trị
    if (!userId && sessionId && req.cookies['session_cart_id'] !== sessionId) {
      this.setSessionCookie(res, sessionId);
    }

    return this.cartService.getOrCreateCart(userId, sessionId, query.cartId);
  }

  /**
   * Thêm item vào giỏ
   */
  @Post(':cartId/items')
  @ApiOperation({ summary: 'Thêm sản phẩm vào giỏ hàng' })
  async addCartItem(
    @Param('cartId') cartId: string,
    @Body() dto: AddToCartDto,
    @GetCurrentUser('id') userId: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    let sessionId = req.cookies['session_cart_id'];
    if (!userId && !sessionId) {
      sessionId = randomUUID();
      this.setSessionCookie(res, sessionId);
    }
    return this.cartService.addCartItem(cartId, dto, userId, sessionId);
  }

  /**
   * Cập nhật số lượng item
   */
  @Put(':cartId/items/:itemId')
  @ApiOperation({ summary: 'Cập nhật số lượng sản phẩm trong giỏ' })
  async updateCartItem(
    @Param('cartId') cartId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @GetCurrentUser('id') userId: string,
    @Req() req: Request,
  ) {
    const sessionId = req.cookies['session_cart_id'];
    return this.cartService.updateCartItem(cartId, itemId, dto, userId, sessionId);
  }

  /**
   * Xóa item khỏi giỏ
   */
  @Delete(':cartId/items/:itemId')
  @ApiOperation({ summary: 'Xóa sản phẩm khỏi giỏ hàng' })
  async removeCartItem(
    @Param('cartId') cartId: string,
    @Param('itemId') itemId: string,
    @GetCurrentUser('id') userId: string,
    @Req() req: Request,
  ) {
    const sessionId = req.cookies['session_cart_id'];
    return this.cartService.removeCartItem(cartId, itemId, userId, sessionId);
  }

  /**
   * Xóa toàn bộ giỏ hàng
   */
  @Delete(':cartId')
  @ApiOperation({ summary: 'Xóa toàn bộ sản phẩm trong giỏ hàng' })
  async clearCart(
    @Param('cartId') cartId: string,
    @GetCurrentUser('id') userId: string,
    @Req() req: Request,
  ) {
    const sessionId = req.cookies['session_cart_id'];
    return this.cartService.clearCart(cartId, userId, sessionId);
  }

  /**
   * Gộp giỏ hàng (Guest -> User) - Endpoint dự phòng nếu FE muốn gọi thủ công
   */
  @Post('merge')
  @ApiOperation({ summary: 'Gộp giỏ hàng session vào giỏ hàng user' })
  async mergeCarts(
    @Body() dto: MergeCartDto,
    @GetCurrentUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!userId) {
      return { success: false, message: 'Authentication required for merging carts' };
    }
    const result = await this.cartService.mergeCarts(userId, dto);
    res.clearCookie('session_cart_id', { path: '/' });
    return result;
  }

  // Helper set cookie cho session cart
  private setSessionCookie(res: Response, sessionId: string) {
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('session_cart_id', sessionId, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
    });
  }
}
