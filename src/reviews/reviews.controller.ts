import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query 
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ModerateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /**
   * Tạo đánh giá mới (Customer)
   */
  @Post()
  create(
    @GetCurrentUser('id') userId: string,
    @Body() createReviewDto: CreateReviewDto
  ) {
    return this.reviewsService.create(userId, createReviewDto);
  }

  /**
   * Lấy đánh giá của một sản phẩm (Public)
   */
  @Public()
  @Get('product/:productId')
  getPublicByProduct(
    @Param('productId') productId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.reviewsService.getPublicByProduct(productId, { 
      page: page ? Number(page) : undefined, 
      limit: limit ? Number(limit) : undefined 
    });
  }

  /**
   * Danh sách toàn bộ đánh giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get()
  findAll(@Query() query: ReviewQueryDto) {
    return this.reviewsService.findAll(query);
  }

  /**
   * Duyệt/Từ chối/Phản hồi đánh giá (Admin)
   */
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Patch(':id/moderate')
  moderate(
    @Param('id') id: string,
    @Body() moderateDto: ModerateReviewDto
  ) {
    return this.reviewsService.moderate(id, moderateDto);
  }

  /**
   * Vote hữu ích / Không hữu ích (Public/Users)
   */
  @Public() // Or remove public if you want only logged-in users to vote
  @Patch(':id/vote')
  vote(
    @Param('id') id: string,
    @Body('isHelpful') isHelpful: boolean
  ) {
    return this.reviewsService.vote(id, isHelpful);
  }
}
