import { 
  Controller, 
  Delete,
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  Req
} from '@nestjs/common';
import type { Request } from 'express';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ModerateReviewDto } from './dto/update-review.dto';
import { ReviewQueryDto } from './dto/review-query.dto';
import { VoteReviewDto } from './dto/vote-review.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { StorageService } from '../storage/storage.service';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Upload ảnh cho đánh giá (Customer)
   */
  @Post('upload-photos')
  @UseInterceptors(FilesInterceptor('photos', 5))
  async uploadPhotos(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Không có file nào được chọn');
    }

    const uploadPromises = files.map(file => 
      this.storageService.uploadFile(file, 'reviews')
    );
    
    const urls = await Promise.all(uploadPromises);
    return { urls };
  }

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

  @Get('me')
  findMyReviews(
    @GetCurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.reviewsService.findMine(userId, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('check-status')
  checkStatus(
    @GetCurrentUser('id') userId: string,
    @Body() body: { productIds: string[] },
  ) {
    return this.reviewsService.checkStatus(userId, body.productIds || []);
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
    @Body() dto: VoteReviewDto,
    @GetCurrentUser('id') userId?: string,
    @Req() req?: Request,
  ) {
    return this.reviewsService.vote(id, dto.isHelpful, userId, req?.ip, req?.headers['user-agent']);
  }

  @Post(':id/helpful')
  @Public()
  markHelpful(
    @Param('id') id: string,
    @Body('helpful') helpful: boolean,
    @GetCurrentUser('id') userId?: string,
    @Req() req?: Request,
  ) {
    return this.reviewsService.vote(id, helpful, userId, req?.ip, req?.headers['user-agent']);
  }

  @Patch('photos/:filename/approve')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  approvePhoto(@Param('filename') filename: string) {
    return { success: true, filename };
  }

  @Delete('photos/:filename')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  deletePhoto(@Param('filename') filename: string) {
    return { success: true, filename };
  }
}
