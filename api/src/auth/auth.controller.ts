import {
  Controller, Post, Body, Get, Delete, Param, Put,
  Req, Res, HttpCode, HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto, ResendVerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Public } from '../common/decorators/public.decorator';
import { GetCurrentUser } from '../common/decorators/get-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Đăng ký tài khoản mới' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('admin/login')
  @ApiOperation({ summary: 'Đăng nhập dành cho Admin/Staff' })
  async adminLogin(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] || '';
    const ip = req.ip || '';
    const sessionCartId = req.cookies['session_cart_id'];

    const result = await this.authService.login(dto, userAgent, ip, sessionCartId);

    // Kiểm tra quyền hạn trước khi cho phép vào Admin
    if (result.user.role === 'CUSTOMER') {
      throw new UnauthorizedException('Bạn không có quyền truy cập vào trang quản trị');
    }

    this.setAdminTokenCookies(res, result.refreshToken, result.rtExpiresAt);
    if (sessionCartId) {
      res.clearCookie('session_cart_id', { path: '/' });
    }

    // Xóa lumi_at (tránh trường hợp còn lưu từ trước)
    res.clearCookie('lumi_at', { path: '/' });

    return result;
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập vào hệ thống' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] ?? 'unknown';
    const ip = req.ip ?? 'unknown';
    const sessionCartId = dto.sessionCartId || req.cookies['session_cart_id'];

    const { accessToken, refreshToken, rtExpiresAt, user, mergedCartId } =
      await this.authService.login(dto, userAgent, ip, sessionCartId);

    // Xóa cookie session_cart_id sau khi đã merge thành công (service đảm nhận việc merge)
    if (sessionCartId) {
      res.clearCookie('session_cart_id', { path: '/' });
    }

    this.setTokenCookies(res, accessToken, refreshToken, rtExpiresAt);
    
    return { 
      success: true, 
      message: 'Đăng nhập thành công', 
      user,
      mergedCartId: mergedCartId || null,
    };
  }

  @Public()
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập bằng tài khoản Google' })
  async googleAuth(
    @Body() dto: GoogleAuthDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] ?? 'unknown';
    const ip = req.ip ?? 'unknown';
    const sessionCartId = dto.sessionCartId || req.cookies['session_cart_id'];

    const { accessToken, refreshToken, rtExpiresAt, user, mergedCartId } =
      await this.authService.googleAuth(dto, userAgent, ip, sessionCartId);

    if (sessionCartId) {
      res.clearCookie('session_cart_id', { path: '/' });
    }

    this.setTokenCookies(res, accessToken, refreshToken, rtExpiresAt);

    return { 
      success: true, 
      message: 'Đăng nhập Google thành công', 
      user,
      mergedCartId: mergedCartId || null,
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lấy Access Token mới bằng Refresh Token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['lumi_rt'];
    if (!refreshToken) throw new UnauthorizedException('Refresh token missing');

    const userAgent = req.headers['user-agent'] ?? 'unknown';
    const ip = req.ip ?? 'unknown';

    const { accessToken, refreshToken: newRefreshToken, rtExpiresAt } =
      await this.authService.refreshTokens(refreshToken, userAgent, ip);

    this.setTokenCookies(res, accessToken, newRefreshToken, rtExpiresAt);
    
    return { success: true };
  }

  @Public()
  @Post('admin/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lấy Access Token mới bằng Refresh Token cho Admin' })
  async adminRefresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['lumi_rt'];
    if (!refreshToken) throw new UnauthorizedException('Refresh token missing');

    const userAgent = req.headers['user-agent'] ?? 'unknown';
    const ip = req.ip ?? 'unknown';

    const { accessToken, refreshToken: newRefreshToken, rtExpiresAt } =
      await this.authService.refreshTokens(refreshToken, userAgent, ip);

    this.setAdminTokenCookies(res, newRefreshToken, rtExpiresAt);
    
    return { success: true, accessToken };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng xuất tài khoản' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['lumi_rt'];
    if (refreshToken) await this.authService.logout(refreshToken);

    res.clearCookie('lumi_at', { path: '/' });
    res.clearCookie('lumi_rt', { path: '/api/auth/refresh' });
    // Also clear guest session cart cookie on logout to avoid showing stale guest cart
    res.clearCookie('session_cart_id', { path: '/' });

    return { success: true, message: 'Đăng xuất thành công' };
  }

  @Post('admin/logout')
  @HttpCode(HttpStatus.OK)
  async adminLogout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies['lumi_rt'];
    if (refreshToken) await this.authService.logout(refreshToken);

    res.clearCookie('lumi_at', { path: '/' });
    res.clearCookie('lumi_rt', { path: '/api/auth/admin/refresh' });
    res.clearCookie('session_cart_id', { path: '/' });

    return { success: true, message: 'Đăng xuất thành công' };
  }

  @Get('sessions')
  async getSessions(@GetCurrentUser('id') userId: string) {
    return this.authService.getSessions(userId);
  }

  @Delete('sessions/:id')
  async revokeSession(
    @GetCurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.authService.revokeSession(userId, id);
  }

  @Put('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @GetCurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ) {
    return this.authService.changePassword(userId, dto, req.cookies['lumi_rt']);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xác thực email' })
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Public()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Gửi lại email xác thực' })
  async resendVerification(@Body() dto: ResendVerifyEmailDto) {
    return this.authService.resendVerifyEmail(dto);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yêu cầu đặt lại mật khẩu' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đặt lại mật khẩu mới' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // Helper dùng chung cho login và refresh
  private setTokenCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
    rtExpiresAt: Date,
  ) {
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('lumi_at', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      path: '/',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('lumi_rt', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      path: '/api/auth/refresh',
      maxAge: rtExpiresAt.getTime() - Date.now(),
    });
  }

  private setAdminTokenCookies(
    res: Response,
    refreshToken: string,
    rtExpiresAt: Date,
  ) {
    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('lumi_rt', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      path: '/api/auth/admin/refresh',
      maxAge: rtExpiresAt.getTime() - Date.now(),
    });
  }
}
