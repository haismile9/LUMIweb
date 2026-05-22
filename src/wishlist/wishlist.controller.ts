import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('wishlist')
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách yêu thích của tôi' })
  getWishlist(@GetCurrentUser('id') userId: string) {
    return this.wishlistService.getWishlist(userId);
  }

  @Get('check/:productId')
  @ApiOperation({ summary: 'Kiểm tra xem sản phẩm đã có trong wishlist chưa' })
  checkStatus(
    @GetCurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    if (!userId) return { inWishlist: false };
    return this.wishlistService.checkStatus(userId, productId);
  }

  @Post()
  @ApiOperation({ summary: 'Thêm vào danh sách yêu thích' })
  addToWishlist(
    @GetCurrentUser('id') userId: string,
    @Body('productId') productId: string,
  ) {
    return this.wishlistService.addToWishlist(userId, productId);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Xóa khỏi danh sách yêu thích' })
  removeFromWishlist(
    @GetCurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    return this.wishlistService.removeFromWishlist(userId, productId);
  }

  @Delete()
  @ApiOperation({ summary: 'Xóa toàn bộ danh sách yêu thích' })
  clearWishlist(@GetCurrentUser('id') userId: string) {
    return this.wishlistService.clearWishlist(userId);
  }
}
