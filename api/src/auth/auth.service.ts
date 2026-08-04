import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { MailTemplateService } from '../mail/mail-template.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { ResendVerifyEmailDto, VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { Redis } from 'ioredis';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { OAuth2Client } from 'google-auth-library';
import { ConfigService } from '@nestjs/config';
import { CartService } from '../cart/cart.service';

@Injectable()
export class AuthService {
  private readonly VERIFY_EMAIL_PREFIX = 'auth:verify-email:';
  private readonly RESET_PASSWORD_PREFIX = 'auth:reset-password:';

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
    private mailTemplateService: MailTemplateService,
    private configService: ConfigService,
    private cartService: CartService,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async register(dto: RegisterDto) {
    // 1. Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // 2. Hash Password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // 3. Create User
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password: hashedPassword,
        role: 'CUSTOMER',
      },
    });

    // 4. Generate Verification Token and save to Redis (expires in 24h)
    const token = crypto.randomBytes(32).toString('hex');
    await this.redis.set(
      `${this.VERIFY_EMAIL_PREFIX}${token}`,
      user.id,
      'EX',
      24 * 60 * 60, // 24 hours
    );

    // 5. Send Verification Email (Async to prevent blocking)
    this.sendVerificationEmail(user.email, token).catch(err => {
      console.error('Failed to send verification email:', err);
    });

    return {
      success: true,
      message: 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      }
    };
  }

  async login(dto: LoginDto, userAgent: string, ip: string, sessionCartId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    if (user.status === 'SUSPENDED') {
      throw new BadRequestException('Tài khoản đã bị tạm khoá. Vui lòng liên hệ hỗ trợ');
    }

    if (!user.password) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    if (!user.emailVerified) {
      throw new BadRequestException('Vui lòng xác thực email trước khi đăng nhập');
    }

    // --- Logic Merge Cart ---
    let mergeResult: any = null;
    if (sessionCartId) {
      try {
        mergeResult = await this.cartService.mergeCarts(user.id, { sessionCartId });
      } catch (error) {
        console.error('Lỗi khi merge cart lúc login:', error?.message || error);
      }
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role, userAgent, ip, dto.rememberMe);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        isEmailVerified: !!user.emailVerified,
        createdAt: user.createdAt,
      },
      mergedCartId: mergeResult?.data?.id || mergeResult?.mergedCartId || null,
      ...tokens,
    };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const key = `${this.VERIFY_EMAIL_PREFIX}${dto.token}`;
    
    // 1. Lấy userId từ Redis
    const userId = await this.redis.get(key);

    if (!userId) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');
    }

    // 2. Cập nhật User trong DB
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        emailVerified: new Date(),
      },
    });

    // 3. Xóa token trong Redis
    await this.redis.del(key);

    return {
      success: true,
      message: 'Email đã được xác thực thành công',
    };
  }

  async resendVerifyEmail(dto: ResendVerifyEmailDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new BadRequestException('Email không hợp lệ');
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email đã được xác thực trước đó');
    }

    // Tạo token mới và lưu vào Redis
    const token = crypto.randomBytes(32).toString('hex');
    await this.redis.set(
      `${this.VERIFY_EMAIL_PREFIX}${token}`,
      user.id,
      'EX',
      24 * 60 * 60,
    );

    this.sendVerificationEmail(user.email, token).catch(err => {
      console.error('Failed to resend verification email:', err);
    });

    return {
      success: true,
      message: 'Đã gửi lại email xác thực',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      // Vì lý do bảo mật, chúng ta vẫn báo thành công để tránh user enumeration
      return { message: 'Nếu email tồn tại, một liên kết đặt lại mật khẩu đã được gửi.' };
    }

    const token = crypto.randomBytes(32).toString('hex');
    await this.redis.set(
      `${this.RESET_PASSWORD_PREFIX}${token}`,
      user.id,
      'EX',
      1 * 60 * 60, // 1 hour for reset password
    );

    this.sendResetPasswordEmail(user.email, token).catch(err => {
      console.error('Failed to send reset password email:', err);
    });

    return {
      success: true,
      message: 'Liên kết đặt lại mật khẩu đã được gửi vào email của bạn.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const key = `${this.RESET_PASSWORD_PREFIX}${dto.token}`;
    const userId = await this.redis.get(key);

    if (!userId) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');
    }

    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Mật khẩu xác nhận không khớp');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      }),
      this.prisma.refreshToken.deleteMany({
        where: { userId },
      }),
    ]);

    await this.redis.del(key);

    return {
      success: true,
      message: 'Mật khẩu đã được đặt lại thành công.',
    };
  }

  async googleAuth(dto: GoogleAuthDto, userAgent: string, ip: string, sessionCartId?: string) {
    // 1. Verify Google token
    const googleUser = await this.verifyGoogleToken(dto.idToken);

    // 2. Tìm OAuth provider record
    let oauthProvider = await this.prisma.oAuthProvider.findUnique({
      where: {
        provider_providerId: {
          provider: 'GOOGLE',
          providerId: googleUser.sub,
        },
      },
      include: { user: true },
    });

    let user;

    if (oauthProvider) {
      // 3a. Đã từng login Google → lấy user
      user = oauthProvider.user;
    } else {
      // 3b. Chưa có OAuth record → tìm theo email
      user = await this.prisma.user.findUnique({
        where: { email: googleUser.email },
      });

      if (!user) {
        // 3c. Tạo user mới nếu chưa tồn tại
        user = await this.prisma.user.create({
          data: {
            email: googleUser.email,
            name: googleUser.name,
            avatar: googleUser.avatar,
            password: null as any, // Google user không có mật khẩu native
            emailVerified: new Date(), // Google đã verify email rồi
          },
        });
      }

      // Tạo liên kết OAuth provider record
      await this.prisma.oAuthProvider.create({
        data: {
          userId: user.id,
          provider: 'GOOGLE',
          providerId: googleUser.sub,
        },
      });
    }

    // 4. Kiểm tra status
    if (user.status === 'SUSPENDED') {
      throw new BadRequestException('Tài khoản đã bị tạm khoá. Vui lòng liên hệ hỗ trợ');
    }

    // --- Logic Merge Cart ---
    let mergeResult: any = null;
    if (sessionCartId) {
      try {
        mergeResult = await this.cartService.mergeCarts(user.id, { sessionCartId });
      } catch (error) {
        console.error('Lỗi khi merge cart lúc login Google:', error?.message || error);
      }
    }

    // 5. Tạo tokens như login thường
    const tokens = await this.generateTokens(user.id, user.email, user.role, userAgent, ip, false);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        isEmailVerified: !!user.emailVerified,
        createdAt: user.createdAt,
      },
      mergedCartId: mergeResult?.data?.id || mergeResult?.mergedCartId || null,
      ...tokens,
    };
  }

  private async verifyGoogleToken(idToken: string) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const client = new OAuth2Client(clientId);

    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: clientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new BadRequestException('Google token không hợp lệ');
      }

      return {
        sub: payload.sub,
        email: payload.email!,
        name: payload.name,
        avatar: payload.picture,
      };
    } catch (error) {
      throw new BadRequestException('Xác thực Google thất bại: ' + error.message);
    }
  }

  async refreshTokens(refreshToken: string, userAgent: string, ip: string) {
    const hashedToken = this.hashToken(refreshToken);
    
    const rtRecord = await this.prisma.refreshToken.findUnique({
      where: { token: hashedToken },
      include: { user: true },
    });

    if (!rtRecord || rtRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.delete({
      where: { id: rtRecord.id },
    });

    return this.generateTokens(rtRecord.user.id, rtRecord.user.email, rtRecord.user.role, userAgent, ip, rtRecord.isRemembered);
  }

  async logout(refreshToken: string) {
    const hashedToken = this.hashToken(refreshToken);
    await this.prisma.refreshToken.deleteMany({
      where: { token: hashedToken },
    });
  }

  async logoutAllDevices(userId: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });
  }

  async getSessions(userId: string) {
    const sessions = await this.prisma.refreshToken.findMany({
      where: { userId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        isRemembered: true,
        createdAt: true,
        expiresAt: true,
      },
    });

    return { sessions, data: sessions };
  }

  async revokeSession(userId: string, id: string) {
    await this.prisma.refreshToken.deleteMany({ where: { id, userId } });
    return { success: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, currentRefreshToken?: string) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Password confirmation does not match');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.password) {
      throw new BadRequestException('Password cannot be changed for this account');
    }

    const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    const currentTokenHash = currentRefreshToken ? this.hashToken(currentRefreshToken) : undefined;

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      }),
      this.prisma.refreshToken.deleteMany({
        where: {
          userId,
          ...(currentTokenHash && { token: { not: currentTokenHash } }),
        },
      }),
    ]);

    return { success: true, message: 'Password changed successfully' };
  }

  // --- Helpers ---

  private async generateTokens(userId: string, email: string, role: string, userAgent: string, ip: string, rememberMe = false) {
    const payload = { sub: userId, email, role };
    
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '15m',
    });

    const refreshToken = crypto.randomBytes(40).toString('hex');
    const hashedRT = this.hashToken(refreshToken);

    const rtExpiresInDays = rememberMe ? 30 : 1;
    const rtExpiresAt = new Date(Date.now() + rtExpiresInDays * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token: hashedRT,
        userAgent,
        ipAddress: ip,
        isRemembered: rememberMe,
        expiresAt: rtExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      rtExpiresAt,
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private async sendVerificationEmail(email: string, token: string) {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    const htmlContent = this.mailTemplateService.buildHtmlTemplate(
      'Xác thực tài khoản của bạn',
      'Chào mừng bạn đến với LUMI Eyewear. Để hoàn tất việc đăng ký tài khoản, vui lòng nhấn vào nút bên dưới để xác thực địa chỉ email của bạn. Đường dẫn này sẽ hết hạn trong 24 giờ.',
      'Xác thực Email',
      verificationUrl
    );

    await this.mailService.sendEmail(
      email,
      'Xác thực tài khoản LUMI',
      htmlContent
    );
  }

  private async sendResetPasswordEmail(email: string, token: string) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    const htmlContent = this.mailTemplateService.buildHtmlTemplate(
      'Yêu cầu đặt lại mật khẩu',
      'Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng nhấn vào nút bên dưới để tạo mật khẩu mới. Đường dẫn này sẽ hết hạn trong 1 giờ.',
      'Đặt lại mật khẩu',
      resetUrl
    );

    await this.mailService.sendEmail(
      email,
      'Đặt lại mật khẩu LUMI',
      htmlContent
    );
  }
}
