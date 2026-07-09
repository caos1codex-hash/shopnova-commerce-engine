#!/usr/bin/env python3
"""Sprint 1.3 - Generate all backend and frontend files"""
import os

BE = "/home/z/my-project/shopnova-commerce-engine/backend/src"
FE = "/home/z/my-project/shopnova-commerce-engine/frontend/src"

def w(base, rel, content):
    full = os.path.join(base, rel)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", errors="replace") as f:
        f.write(content)
    print(f"  [{('BE' if 'backend' in base else 'FE')}] {rel}")

# ============================================================
# BACKEND - AUTH DTOs
# ============================================================
w(BE, "modules/auth/dto/login.dto.ts", '''import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePass123!' })
  @IsString()
  @MinLength(1)
  password: string;
}
''')

w(BE, "modules/auth/dto/register.dto.ts", '''import { IsEmail, IsString, MinLength, MaxLength, IsOptional, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: 'johndoe' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username must be alphanumeric' })
  username?: string;

  @ApiProperty({ example: 'SecurePass123!' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)/, {
    message: 'Password must contain uppercase, lowercase, and number',
  })
  password: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;
}
''')

w(BE, "modules/auth/dto/change-password.dto.ts", '''import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
  @ApiProperty({ example: 'CurrentPass123!' })
  @IsString()
  currentPassword: string;

  @ApiProperty({ example: 'NewSecurePass456!' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}
''')

w(BE, "modules/auth/dto/forgot-password.dto.ts", '''import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;
}
''')

w(BE, "modules/auth/dto/reset-password.dto.ts", '''import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
  @ApiProperty({ example: 'reset-token-uuid' })
  @IsString()
  token: string;

  @ApiProperty({ example: 'NewSecurePass456!' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}
''')

w(BE, "modules/auth/dto/verify-email.dto.ts", '''import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyEmailDto {
  @ApiProperty({ example: 'verification-token-uuid' })
  @IsString()
  token: string;
}
''')

w(BE, "modules/auth/dto/update-profile.dto.ts", '''import { IsString, IsOptional, MinLength, MaxLength, IsEmail } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'John' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: '+595991234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.jpg' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}
''')

w(BE, "modules/auth/dto/index.ts", '''export { RegisterDto } from './register.dto';
export { LoginDto } from './login.dto';
export { ChangePasswordDto } from './change-password.dto';
export { ForgotPasswordDto } from './forgot-password.dto';
export { ResetPasswordDto } from './reset-password.dto';
export { VerifyEmailDto } from './verify-email.dto';
export { UpdateProfileDto } from './update-profile.dto';
export { AuthResponseDto } from './auth-response.dto';
''')

# ============================================================
# BACKEND - AUTH SERVICE (Complete rewrite)
# ============================================================
w(BE, "modules/auth/auth.service.ts", '''import {
  Injectable, ConflictException, UnauthorizedException,
  Logger, BadRequestException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  RegisterDto, LoginDto, AuthResponseDto,
  ChangePasswordDto, ForgotPasswordDto, ResetPasswordDto,
  UpdateProfileDto,
} from './dto';
import { JwtPayload } from '../../common/interfaces';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  // ─── REGISTER ─────────────────────────────────────────
  async register(dto: RegisterDto, req?: any): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    if (dto.username) {
      const existingUsername = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (existingUsername) throw new ConflictException('Username already taken');
    }

    const clientRole = await this.prisma.role.findFirst({ where: { name: 'CLIENT' } });
    if (!clientRole) throw new Error('CLIENT role not found. Run database seed first.');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        roleId: clientRole.id,
        status: 'PENDING_VERIFICATION',
      },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });

    // Create verification token
    const verifyToken = crypto.randomUUID();
    await this.prisma.verificationToken.create({
      data: {
        token: verifyToken,
        userId: user.id,
        type: 'email_verification',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
      },
    });

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        action: 'USER_REGISTER',
        entity: 'User',
        entityId: user.id,
        newValue: { email: user.email, firstName: user.firstName, lastName: user.lastName },
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    this.logger.log(`User registered: ${user.email} (verification token created)`);
    return this.generateTokens(user, req);
  }

  // ─── LOGIN ────────────────────────────────────────────
  async login(dto: LoginDto, req?: any): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });

    if (!user) {
      await this.logFailedAuth(dto.email, req);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === 'BLOCKED') {
      await this.logFailedAuth(dto.email, req, user.id);
      throw new UnauthorizedException('Account is blocked. Contact support.');
    }

    if (user.status === 'INACTIVE' || !user.isActive) {
      await this.logFailedAuth(dto.email, req, user.id);
      throw new UnauthorizedException('Account is deactivated');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      await this.logFailedAuth(dto.email, req, user.id);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Update login timestamp
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Create session
    const session = await this.createUserSession(user.id, req);

    // Audit
    await this.prisma.auditLog.create({
      data: {
        action: 'USER_LOGIN',
        entity: 'User',
        entityId: user.id,
        newValue: { sessionId: session.id, device: session.device },
        userId: user.id,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    this.logger.log(`User logged in: ${user.email}`);
    return this.generateTokens(user, req);
  }

  // ─── LOGOUT ───────────────────────────────────────────
  async logout(userId: string, token?: string, req?: any) {
    // Deactivate all sessions or specific one
    if (token) {
      await this.prisma.userSession.updateMany({
        where: { userId, token, isActive: true },
        data: { isActive: false },
      });
    } else {
      await this.prisma.userSession.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        action: 'USER_LOGOUT',
        entity: 'User',
        entityId: userId,
        userId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });
  }

  // ─── REFRESH TOKEN ────────────────────────────────────
  async refreshToken(userId: string): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('User not found');

    // Clean expired sessions
    await this.prisma.userSession.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });

    return this.generateTokens(user);
  }

  // ─── PROFILE ──────────────────────────────────────────
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, username: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, status: true, isActive: true, emailVerified: true,
        lastLoginAt: true, roleId: true, createdAt: true,
        role: {
          select: {
            name: true, description: true,
            permissions: { select: { permission: { select: { name: true, module: true, description: true } } } },
          },
        },
      },
    });
    if (!user) throw new UnauthorizedException('User not found');

    const permissions = user.role.permissions.map((rp: any) => rp.permission);
    const { role, ...rest } = user;
    return {
      ...rest,
      role: { name: role.name, description: role.description },
      permissions,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const oldProfile = { firstName: user.firstName, lastName: user.lastName, phone: user.phone, avatarUrl: user.avatarUrl };

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true, email: true, username: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, status: true, emailVerified: true, createdAt: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'UPDATE_PROFILE',
        entity: 'User',
        entityId: userId,
        oldValue: oldProfile as any,
        newValue: dto as any,
        userId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    return updated;
  }

  // ─── CHANGE PASSWORD ──────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDto, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    // Invalidate all sessions except current
    await this.prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'CHANGE_PASSWORD',
        entity: 'User',
        entityId: userId,
        userId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    this.logger.log(`Password changed for user ${userId} - all sessions invalidated`);
    return { message: 'Password changed successfully. Please login again.' };
  }

  // ─── FORGOT PASSWORD ──────────────────────────────────
  async forgotPassword(dto: ForgotPasswordDto, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      // Don't reveal if email exists (security)
      return { message: 'If the email exists, a reset link has been sent.' };
    }

    const token = crypto.randomUUID();
    await this.prisma.passwordResetToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'PASSWORD_RESET_REQUESTED',
        entity: 'User',
        entityId: user.id,
        userId: user.id,
        ipAddress: req?.ip,
      },
    });

    this.logger.log(`Password reset requested for ${dto.email}`);
    return { message: 'If the email exists, a reset link has been sent.' };
  }

  // ─── RESET PASSWORD ───────────────────────────────────
  async resetPassword(dto: ResetPasswordDto, req?: any) {
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
      include: { user: true },
    });

    if (!resetToken) throw new BadRequestException('Invalid or expired reset token');
    if (resetToken.usedAt) throw new BadRequestException('Token already used');
    if (resetToken.expiresAt < new Date()) throw new BadRequestException('Token expired');

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash: newPasswordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.userSession.updateMany({
        where: { userId: resetToken.userId, isActive: true },
        data: { isActive: false },
      }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        action: 'PASSWORD_RESET_COMPLETED',
        entity: 'User',
        entityId: resetToken.userId,
        userId: resetToken.userId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    this.logger.log(`Password reset completed for user ${resetToken.userId}`);
    return { message: 'Password reset successfully. Please login with your new password.' };
  }

  // ─── VERIFY EMAIL ─────────────────────────────────────
  async verifyEmail(token: string, req?: any) {
    const verification = await this.prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verification) throw new BadRequestException('Invalid verification token');
    if (verification.usedAt) throw new BadRequestException('Token already used');
    if (verification.expiresAt < new Date()) throw new BadRequestException('Token expired');

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: verification.userId },
        data: { emailVerified: true, status: 'ACTIVE' },
      }),
      this.prisma.verificationToken.update({
        where: { id: verification.id },
        data: { usedAt: new Date() },
      }),
    ]);

    await this.prisma.auditLog.create({
      data: {
        action: 'EMAIL_VERIFIED',
        entity: 'User',
        entityId: verification.userId,
        userId: verification.userId,
        ipAddress: req?.ip,
      },
    });

    return { message: 'Email verified successfully.' };
  }

  // ─── GOOGLE OAUTH ─────────────────────────────────────
  async validateGoogleUser(googleProfile: any, req?: any): Promise<AuthResponseDto> {
    let user: any = await this.prisma.user.findUnique({
      where: { email: googleProfile.email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        oauthAccounts: true,
      },
    });

    if (user) {
      const existingOauth = user.oauthAccounts.find((a: any) => a.provider === 'google');
      if (existingOauth) {
        await this.prisma.oAuthAccount.update({
          where: { id: existingOauth.id },
          data: { accessToken: googleProfile.accessToken },
        });
      } else {
        await this.prisma.oAuthAccount.create({
          data: {
            provider: 'google',
            providerId: googleProfile.googleId,
            accessToken: googleProfile.accessToken,
            userId: user.id,
          },
        });
      }
    } else {
      const clientRole = await this.prisma.role.findFirst({ where: { name: 'CLIENT' } });
      if (!clientRole) throw new Error('CLIENT role not found');

      const randomPassword = await bcrypt.hash(crypto.randomUUID(), 12);

      user = await this.prisma.user.create({
        data: {
          email: googleProfile.email,
          firstName: googleProfile.firstName,
          lastName: googleProfile.lastName,
          avatarUrl: googleProfile.avatarUrl,
          emailVerified: true,
          status: 'ACTIVE',
          passwordHash: randomPassword,
          roleId: clientRole.id,
          oauthAccounts: {
            create: {
              provider: 'google',
              providerId: googleProfile.googleId,
              accessToken: googleProfile.accessToken,
            },
          },
        },
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      });

      await this.prisma.auditLog.create({
        data: {
          action: 'GOOGLE_OAUTH_REGISTER',
          entity: 'User',
          entityId: user.id,
          newValue: { provider: 'google', email: user.email },
          userId: user.id,
          ipAddress: req?.ip,
          userAgent: req?.headers?.['user-agent'],
        },
      });
    }

    // Update login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await this.createUserSession(user.id, req);

    await this.prisma.auditLog.create({
      data: {
        action: 'GOOGLE_OAUTH_LOGIN',
        entity: 'User',
        entityId: user.id,
        userId: user.id,
        ipAddress: req?.ip,
      },
    });

    return this.generateTokens(user, req);
  }

  // ─── SESSIONS MANAGEMENT ──────────────────────────────
  async getSessions(userId: string) {
    return this.prisma.userSession.findMany({
      where: { userId },
      orderBy: { lastActivity: 'desc' },
      take: 50,
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const session = await this.prisma.userSession.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) throw new NotFoundException('Session not found');
    return this.prisma.userSession.update({
      where: { id: sessionId },
      data: { isActive: false },
    });
  }

  async revokeAllSessions(userId: string) {
    return this.prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  }

  // ─── HELPERS ─────────────────────────────────────────
  private async createUserSession(userId: string, req?: any) {
    // Clean expired sessions for this user
    await this.prisma.userSession.deleteMany({
      where: { userId, expiresAt: { lt: new Date() } },
    });

    const refreshToken = this.config.get<string>('jwt.refreshExpiresIn') ?? '7d';
    const expiresMs = this.parseDuration(refreshToken);

    const device = this.parseDevice(req?.headers?.['user-agent'] || '');

    return this.prisma.userSession.create({
      data: {
        token: crypto.randomUUID(),
        userId,
        device,
        ipAddress: req?.ip || req?.connection?.remoteAddress,
        userAgent: req?.headers?.['user-agent'],
        expiresAt: new Date(Date.now() + expiresMs),
        lastActivity: new Date(),
      },
    });
  }

  private async logFailedAuth(email: string, req?: any, userId?: string) {
    await this.prisma.auditLog.create({
      data: {
        action: 'LOGIN_FAILED',
        entity: 'User',
        newValue: { email },
        userId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    await this.prisma.systemLog.create({
      data: {
        level: 'SECURITY',
        message: `Failed login attempt for email: ${email}`,
        module: 'auth',
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
        userId,
      },
    });
  }

  private parseDevice(ua: string): string {
    if (!ua) return 'Unknown';
    if (ua.includes('Mobile')) return 'Mobile';
    if (ua.includes('Tablet')) return 'Tablet';
    if (ua.includes('Edg')) return 'Edge Desktop';
    if (ua.includes('Chrome')) return 'Chrome Desktop';
    if (ua.includes('Firefox')) return 'Firefox Desktop';
    if (ua.includes('Safari')) return 'Safari Desktop';
    return 'Desktop';
  }

  private parseDuration(duration: string): number {
    const match = duration.match(/^(\\d+)([dhms])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;
    const num = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 'd': return num * 24 * 60 * 60 * 1000;
      case 'h': return num * 60 * 60 * 1000;
      case 'm': return num * 60 * 1000;
      case 's': return num * 1000;
      default: return 7 * 24 * 60 * 60 * 1000;
    }
  }

  private async generateTokens(user: any, req?: any): Promise<AuthResponseDto> {
    const permissions = user.role?.permissions?.map((rp: any) => rp.permission?.name) || [];

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.secret') ?? 'fallback-secret',
        expiresIn: (this.config.get<string>('jwt.expiresIn') ?? '24h') as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.refreshSecret') ?? 'fallback-refresh-secret',
        expiresIn: (this.config.get<string>('jwt.refreshExpiresIn') ?? '7d') as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        roleId: user.roleId,
        permissions,
      },
    };
  }
}
''')

# ============================================================
# BACKEND - AUTH CONTROLLER (Complete rewrite)
# ============================================================
w(BE, "modules/auth/auth.controller.ts", '''import {
  Controller, Post, Get, Patch, Put, UseGuards, Request, Body,
  HttpCode, HttpStatus, Query,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  RegisterDto, LoginDto, ChangePasswordDto,
  ForgotPasswordDto, ResetPasswordDto, VerifyEmailDto,
  UpdateProfileDto,
} from './dto';
import { Public, CurrentUser } from '../../common/decorators';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() dto: RegisterDto, @Request() req: any) {
    return this.authService.register(dto, req);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async login(@Body() dto: LoginDto, @Request() req: any) {
    return this.authService.login(dto, req);
  }

  @Post('logout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and invalidate sessions' })
  async logout(@CurrentUser() user: any, @Request() req: any) {
    return this.authService.logout(user.id, undefined, req);
  }

  @Post('refresh')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(@CurrentUser('id') userId: string) {
    return this.authService.refreshToken(userId);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get current authenticated user profile' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.authService.getProfile(userId);
  }

  @Patch('profile')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update own profile' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
    @Request() req: any,
  ) {
    return this.authService.updateProfile(userId, dto, req);
  }

  @Post('change-password')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Change own password' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
    @Request() req: any,
  ) {
    return this.authService.changePassword(userId, dto, req);
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset email' })
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Request() req: any) {
    return this.authService.forgotPassword(dto, req);
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password with token' })
  async resetPassword(@Body() dto: ResetPasswordDto, @Request() req: any) {
    return this.authService.resetPassword(dto, req);
  }

  @Public()
  @Post('verify-email')
  @ApiOperation({ summary: 'Verify email with token' })
  async verifyEmail(@Body() dto: VerifyEmailDto, @Request() req: any) {
    return this.authService.verifyEmail(dto.token, req);
  }

  @Get('sessions')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get current user sessions' })
  async getSessions(@CurrentUser('id') userId: string) {
    return this.authService.getSessions(userId);
  }

  @Post('sessions/revoke-all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all other sessions' })
  async revokeAllSessions(@CurrentUser('id') userId: string) {
    return this.authService.revokeAllSessions(userId);
  }

  @Post('sessions/:id/revoke')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a specific session' })
  async revokeSession(@CurrentUser('id') userId: string, @Param('id') sessionId: string) {
    return this.authService.revokeSession(userId, sessionId);
  }

  @Get('google')
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiOperation({ summary: 'Initiate Google OAuth' })
  googleAuth() {}

  @Get('google/callback')
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiOperation({ summary: 'Google OAuth callback' })
  googleAuthCallback(@Request() req: any) {
    return this.authService.validateGoogleUser(req.user, req);
  }
}

import { Param } from '@nestjs/common';
''')

# ============================================================
# BACKEND - USERS CONTROLLER (Enhanced)
# ============================================================
w(BE, "modules/users/users.controller.ts", '''import { Controller, Get, Patch, Delete, Param, Query, Post, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto, BlockUserDto } from './dto';
import { PaginationDto } from '../../common/dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { CurrentUser, RequirePermissions } from '../../common/decorators';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.view_all')
  @ApiOperation({ summary: 'List all users (admin/developer)' })
  findAll(@Query() pagination: PaginationDto) {
    return this.usersService.findAll(pagination);
  }

  @Get('stats')
  @RequirePermissions('analytics.view')
  @ApiOperation({ summary: 'Get user statistics' })
  getStats() {
    return this.usersService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user profile' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser('id') currentUserId: string, @Req() req: any) {
    return this.usersService.update(id, dto, currentUserId, req);
  }

  @Post(':id/block')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Block a user (admin only)' })
  blockUser(@Param('id') id: string, @Body() dto: BlockUserDto, @CurrentUser('id') adminId: string, @Req() req: any) {
    return this.usersService.blockUser(id, dto, adminId, req);
  }

  @Post(':id/activate')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Activate a user (admin only)' })
  activateUser(@Param('id') id: string, @CurrentUser('id') adminId: string, @Req() req: any) {
    return this.usersService.activateUser(id, adminId, req);
  }

  @Delete(':id')
  @RequirePermissions('users.delete')
  @ApiOperation({ summary: 'Soft delete user (developer only)' })
  remove(@Param('id') id: string, @CurrentUser('id') currentUserId: string, @Req() req: any) {
    return this.usersService.remove(id, currentUserId, req);
  }

  @Get(':id/audit')
  @RequirePermissions('audit.view')
  @ApiOperation({ summary: 'Get user audit history' })
  getAuditHistory(@Param('id') id: string) {
    return this.usersService.getAuditHistory(id);
  }

  @Get(':id/orders')
  @ApiOperation({ summary: 'Get user orders' })
  getOrders(@Param('id') id: string, @Query() pagination: PaginationDto) {
    return this.usersService.getOrders(id, pagination);
  }

  @Get(':id/addresses')
  @ApiOperation({ summary: 'Get user addresses' })
  getAddresses(@Param('id') id: string) {
    return this.usersService.getAddresses(id);
  }
}
''')

# ============================================================
# BACKEND - USERS SERVICE (Enhanced)
# ============================================================
w(BE, "modules/users/users.service.ts", '''import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UpdateUserDto, BlockUserDto } from './dto';
import { PaginationDto } from '../../common/dto';
import { Prisma, UserStatus } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = pagination.sortOrder ?? 'desc';
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = pagination.search
      ? {
          OR: [
            { email: { contains: pagination.search, mode: 'insensitive' } },
            { firstName: { contains: pagination.search, mode: 'insensitive' } },
            { lastName: { contains: pagination.search, mode: 'insensitive' } },
            { username: { contains: pagination.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy as string]: sortOrder as Prisma.SortOrder },
        select: {
          id: true, email: true, username: true, firstName: true, lastName: true,
          phone: true, avatarUrl: true, status: true, isActive: true, emailVerified: true,
          lastLoginAt: true, createdAt: true,
          role: { select: { name: true, description: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getStats() {
    const [total, byStatus, recentRegistrations] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({ by: ['status'], _count: { id: true } }),
      this.prisma.user.count({
        where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const item of byStatus) {
      statusCounts[item.status] = item._count.id;
    }

    return { total, byStatus: statusCounts, recentRegistrations };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, username: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, status: true, isActive: true, emailVerified: true,
        lastLoginAt: true, createdAt: true,
        role: { select: { name: true, description: true, permissions: true } },
        addresses: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto, currentUserId: string, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    // Only own profile or admin
    if (id !== currentUserId) {
      const currentUser = await this.prisma.user.findUnique({ where: { id: currentUserId }, select: { role: { select: { name: true } } } });
      if (!currentUser || (currentUser.role.name !== 'ADMIN' && currentUser.role.name !== 'DEVELOPER')) {
        throw new ForbiddenException('Cannot update other users profile');
      }
    }

    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (existing) throw new ConflictException('Email already in use');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: dto,
      select: {
        id: true, email: true, username: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, status: true, isActive: true, emailVerified: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'ADMIN_UPDATE_USER',
        entity: 'User',
        entityId: id,
        oldValue: { firstName: user.firstName, lastName: user.lastName } as any,
        newValue: dto as any,
        userId: currentUserId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    return updated;
  }

  async blockUser(id: string, dto: BlockUserDto, adminId: string, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role.name === 'DEVELOPER') throw new ForbiddenException('Cannot block developer accounts');
    if (user.id === adminId) throw new BadRequestException('Cannot block yourself');

    // Revoke all sessions
    await this.prisma.userSession.updateMany({
      where: { userId: id, isActive: true },
      data: { isActive: false },
    });

    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: 'BLOCKED', isActive: false },
      select: { id: true, email: true, status: true, isActive: true },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'BLOCK_USER',
        entity: 'User',
        entityId: id,
        newValue: { reason: dto.reason, blockedBy: adminId },
        userId: adminId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    return updated;
  }

  async activateUser(id: string, adminId: string, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: 'ACTIVE', isActive: true },
      select: { id: true, email: true, status: true, isActive: true },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'ACTIVATE_USER',
        entity: 'User',
        entityId: id,
        userId: adminId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    return updated;
  }

  async remove(id: string, currentUserId: string, req?: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.id === currentUserId) throw new BadRequestException('Cannot delete yourself');

    const updated = await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'INACTIVE', isActive: false },
      select: { id: true, email: true, status: true },
    });

    await this.prisma.auditLog.create({
      data: {
        action: 'SOFT_DELETE_USER',
        entity: 'User',
        entityId: id,
        oldValue: { email: user.email } as any,
        userId: currentUserId,
        ipAddress: req?.ip,
        userAgent: req?.headers?.['user-agent'],
      },
    });

    return updated;
  }

  async getAuditHistory(userId: string) {
    return this.prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        action: true, entity: true, createdAt: true, ipAddress: true,
        oldValue: true, newValue: true,
      },
    });
  }

  async getOrders(userId: string, pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        skip, take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getAddresses(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: { isDefault: 'desc' },
    });
  }
}
''')

# ============================================================
# BACKEND - USERS DTOs
# ============================================================
w(BE, "modules/users/dto/block-user.dto.ts", '''import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class BlockUserDto {
  @ApiPropertyOptional({ example: 'Violation of terms' })
  @IsOptional()
  @IsString()
  reason?: string;
}
''')

w(BE, "modules/users/dto/index.ts", '''export { UpdateUserDto } from './update-user.dto';
export { BlockUserDto } from './block-user.dto';
''')

# ============================================================
# FRONTEND - AUTH COMPONENTS
# ============================================================
w(FE, "components/auth/AuthCard.tsx", '''"use client";

import { cn } from "@/lib/utils";

interface AuthCardProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function AuthCard({ children, title, subtitle }: AuthCardProps) {
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold gradient-text mb-2">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--text-muted)]">{subtitle}</p>}
        </div>
        <div className="glass rounded-2xl p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
''')

w(FE, "components/auth/GlassInput.tsx", '''"use client";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, icon, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-sm font-medium text-[var(--text-secondary)]">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              "w-full px-4 py-3 rounded-xl bg-white/5 border text-[var(--text-primary)]",
              "placeholder:text-[var(--text-muted)]",
              "focus:outline-none focus:border-[var(--accent-primary)] focus:bg-white/[0.07]",
              "transition-all duration-200 text-sm",
              icon ? "pl-10" : "",
              error ? "border-[var(--error)]" : "border-[var(--glass-border)]",
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="text-xs text-[var(--error)]">{error}</p>
        )}
      </div>
    );
  }
);
GlassInput.displayName = "GlassInput";
''')

w(FE, "components/auth/GoogleLoginButton.tsx", '''"use client";

import { GlassButton } from "@/components/ui";

interface GoogleLoginButtonProps {
  onClick?: () => void;
  loading?: boolean;
}

export function GoogleLoginButton({ onClick, loading }: GoogleLoginButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-[var(--glass-border)] bg-white/5 hover:bg-white/10 text-sm font-medium text-[var(--text-primary)] transition-all duration-200 disabled:opacity-50"
    >
      <svg width="18" height="18" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
      {loading ? "Conectando..." : "Continuar con Google"}
    </button>
  );
}
''')

w(FE, "components/auth/ProfileCard.tsx", '''"use client";

import { GlassCard, Badge, StatusDot, LoadingState } from "@/components/ui";

interface ProfileCardProps {
  user: any;
  onEdit?: () => void;
}

const statusLabels: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "Activo", color: "text-[var(--success)]" },
  INACTIVE: { label: "Inactivo", color: "text-[var(--text-muted)]" },
  BLOCKED: { label: "Bloqueado", color: "text-[var(--error)]" },
  PENDING_VERIFICATION: { label: "Pendiente", color: "text-[var(--warning)]" },
};

export function ProfileCard({ user, onEdit }: ProfileCardProps) {
  if (!user) return <LoadingState size="sm" />;

  const statusInfo = statusLabels[user.status] || statusLabels.ACTIVE;

  return (
    <GlassCard>
      <div className="flex items-start gap-5">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-2xl font-bold flex-shrink-0">
          {user.firstName?.[0] || "?"}
          {user.lastName?.[0] || ""}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold">
              {user.firstName} {user.lastName}
            </h2>
            <span className={`text-xs font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
            {user.emailVerified && (
              <Badge variant="success">verificado</Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">{user.email}</p>
          {user.username && (
            <p className="text-xs text-[var(--text-muted)]">@{user.username}</p>
          )}
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-[var(--text-muted)]">
            {user.phone && <span>Tel: {user.phone}</span>}
            <span>Rol: {user.role?.name || "N/A"}</span>
            <span>Miembro desde: {new Date(user.createdAt).toLocaleDateString("es")}</span>
          </div>
        </div>
        {onEdit && (
          <button
            onClick={onEdit}
            className="px-4 py-2 rounded-xl glass glass-hover text-sm font-medium transition-all"
          >
            Editar
          </button>
        )}
      </div>
    </GlassCard>
  );
}
''')

w(FE, "components/auth/SecurityCard.tsx", '''"use client";

import { GlassCard, GlassButton, LoadingState } from "@/components/ui";
import { useState } from "react";
import api from "@/lib/api";

export function SecurityCard() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const current = (form.elements.namedItem("currentPassword") as HTMLInputElement).value;
    const newPass = (form.elements.namedItem("newPassword") as HTMLInputElement).value;
    const confirm = (form.elements.namedItem("confirmPassword") as HTMLInputElement).value;

    if (newPass !== confirm) {
      setMessage({ type: "error", text: "Las contrasenas no coinciden" });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      await api.post("/auth/change-password", { currentPassword: current, newPassword: newPass });
      setMessage({ type: "success", text: "Contrasena cambiada. Inicia sesion de nuevo." });
      form.reset();
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.message || "Error al cambiar contrasena" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassCard>
      <h3 className="text-lg font-semibold mb-4">Seguridad</h3>
      {message && (
        <div className={`mb-4 p-3 rounded-xl text-sm ${
          message.type === "success"
            ? "bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20"
            : "bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20"
        }`}>
          {message.text}
        </div>
      )}
      <form onSubmit={handleChangePassword} className="space-y-4">
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Contrasena actual</label>
          <input name="currentPassword" type="password" required
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Nueva contrasena</label>
          <input name="newPassword" type="password" required minLength={8}
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <div>
          <label className="block text-sm text-[var(--text-secondary)] mb-1">Confirmar nueva contrasena</label>
          <input name="confirmPassword" type="password" required minLength={8}
            className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
        </div>
        <GlassButton type="submit" variant="secondary" disabled={loading}>
          {loading ? "Cambiando..." : "Cambiar Contrasena"}
        </GlassButton>
      </form>
    </GlassCard>
  );
}
''')

w(FE, "components/auth/index.ts", '''export { AuthCard } from "./AuthCard";
export { GlassInput } from "./GlassInput";
export { GoogleLoginButton } from "./GoogleLoginButton";
export { ProfileCard } from "./ProfileCard";
export { SecurityCard } from "./SecurityCard";
''')

# ============================================================
# FRONTEND - LOGIN PAGE (Wired)
# ============================================================
w(FE, "app/auth/login/page.tsx", '''"use client";

import { useState } from "react";
import { AuthCard, GlassInput, GoogleLoginButton } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const data = res.data?.data || res.data;
      setAuth(data.user, data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      // Redirect based on role
      if (data.user.role === "DEVELOPER") router.push("/developer");
      else if (data.user.role === "ADMIN") router.push("/admin");
      else router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.message || "Error al iniciar sesion");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    window.location.href = "/api/auth/google";
  };

  return (
    <AuthCard title="Iniciar Sesion" subtitle="Accede a tu cuenta de ShopNova">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
            {error}
          </div>
        )}
        <GlassInput
          label="Email"
          type="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <GlassInput
          label="Contrasena"
          type="password"
          placeholder="********"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="text-right">
          <Link href="/auth/forgot-password" className="text-xs text-[var(--accent-secondary)] hover:underline">
            Olvidaste tu contrasena?
          </Link>
        </div>
        <GlassButton type="submit" disabled={loading} className="w-full">
          {loading ? "Ingresando..." : "Ingresar"}
        </GlassButton>
      </form>
      <div className="mt-4">
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
          <span className="text-xs text-[var(--text-muted)]">o</span>
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
        </div>
        <GoogleLoginButton onClick={handleGoogle} />
      </div>
      <p className="text-center text-sm text-[var(--text-muted)] mt-6">
        No tienes cuenta?{" "}
        <Link href="/auth/register" className="text-[var(--accent-secondary)] hover:underline font-medium">
          Registrate
        </Link>
      </p>
    </AuthCard>
  );
}
''')

# ============================================================
# FRONTEND - REGISTER PAGE (Wired)
# ============================================================
w(FE, "app/auth/register/page.tsx", '''"use client";

import { useState } from "react";
import { AuthCard, GlassInput, GoogleLoginButton } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";

export default function RegisterPage() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const router = useRouter();

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/register", form);
      const data = res.data?.data || res.data;
      setAuth(data.user, data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.message || "Error al registrarse");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Crear Cuenta" subtitle="Unete a ShopNova">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <GlassInput label="Nombre" value={form.firstName} onChange={update("firstName")} placeholder="Juan" required />
          <GlassInput label="Apellido" value={form.lastName} onChange={update("lastName")} placeholder="Perez" required />
        </div>
        <GlassInput label="Email" type="email" value={form.email} onChange={update("email")} placeholder="tu@email.com" required />
        <GlassInput label="Contrasena" type="password" value={form.password} onChange={update("password")} placeholder="Min. 8 caracteres" required minLength={8} />
        <GlassInput label="Telefono (opcional)" type="tel" value={form.phone} onChange={update("phone")} placeholder="+595991234567" />
        <GlassButton type="submit" disabled={loading} className="w-full">
          {loading ? "Creando cuenta..." : "Registrarse"}
        </GlassButton>
      </form>
      <div className="mt-4">
        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
          <span className="text-xs text-[var(--text-muted)]">o</span>
          <div className="flex-1 h-px bg-[var(--glass-border)]" />
        </div>
        <GoogleLoginButton />
      </div>
      <p className="text-center text-sm text-[var(--text-muted)] mt-6">
        Ya tienes cuenta?{" "}
        <Link href="/auth/login" className="text-[var(--accent-secondary)] hover:underline font-medium">
          Inicia sesion
        </Link>
      </p>
    </AuthCard>
  );
}
''')

# ============================================================
# FRONTEND - FORGOT PASSWORD PAGE
# ============================================================
w(FE, "app/auth/forgot-password/page.tsx", '''"use client";

import { useState } from "react";
import { AuthCard, GlassInput } from "@/components/auth";
import { GlassButton } from "@/components/ui";
import Link from "next/link";
import api from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.message || "Error al procesar solicitud");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Recuperar Contrasena" subtitle="Te enviaremos un enlace de restablecimiento">
      {sent ? (
        <div className="text-center space-y-4">
          <div className="text-4xl mb-2">✉️</div>
          <p className="text-sm text-[var(--text-secondary)]">
            Si el email existe, enviamos un enlace de recuperacion a <strong>{email}</strong>.
          </p>
          <Link href="/auth/login" className="inline-block text-[var(--accent-secondary)] text-sm hover:underline">
            Volver al login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[var(--error)]/10 text-[var(--error)] border border-[var(--error)]/20 text-sm">
              {error}
            </div>
          )}
          <p className="text-sm text-[var(--text-muted)]">
            Ingresa tu email y te enviaremos instrucciones para restablecer tu contrasena.
          </p>
          <GlassInput
            label="Email"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <GlassButton type="submit" disabled={loading} className="w-full">
            {loading ? "Enviando..." : "Enviar enlace"}
          </GlassButton>
          <p className="text-center text-sm text-[var(--text-muted)]">
            <Link href="/auth/login" className="text-[var(--accent-secondary)] hover:underline">
              Volver al login
            </Link>
          </p>
        </form>
      )}
    </AuthCard>
  );
}
''')

# ============================================================
# FRONTEND - PROFILE PAGE
# ============================================================
w(FE, "app/profile/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { ProfileCard, SecurityCard } from "@/components/auth";
import { GlassCard, GlassButton, LoadingState } from "@/components/ui";
import { useAuthStore } from "@/stores/auth.store";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchProfile = async () => {
      try {
        const res = await api.get("/auth/me");
        setProfile(res.data?.data || res.data);
        setEditForm({
          firstName: res.data?.data?.firstName || "",
          lastName: res.data?.data?.lastName || "",
          phone: res.data?.data?.phone || "",
        });
        const sessRes = await api.get("/auth/sessions");
        setSessions(sessRes.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [isAuthenticated]);

  const handleSaveProfile = async () => {
    try {
      const res = await api.patch("/auth/profile", editForm);
      setProfile(res.data?.data || res.data);
      setEditing(false);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleRevokeAll = async () => {
    if (!confirm("Cerrar todas las sesiones excepto esta?")) return;
    try {
      await api.post("/auth/sessions/revoke-all");
      setSessions([]);
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading || loading) return <div className="p-8"><LoadingState /></div>;
  if (!isAuthenticated) return null;

  return (
    <div className="max-w-3xl mx-auto p-4 lg:p-6 space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">Mi Perfil</h1>
      <ProfileCard user={profile} onEdit={() => setEditing(!editing)} />
      {editing && (
        <GlassCard>
          <h3 className="text-lg font-semibold mb-4">Editar Perfil</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-1">Nombre</label>
                <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
              </div>
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-1">Apellido</label>
                <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
              </div>
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">Telefono</label>
              <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]" />
            </div>
            <div className="flex gap-2">
              <GlassButton variant="secondary" onClick={handleSaveProfile}>Guardar</GlassButton>
              <GlassButton variant="ghost" onClick={() => setEditing(false)}>Cancelar</GlassButton>
            </div>
          </div>
        </GlassCard>
      )}
      <SecurityCard />
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Sesiones Activas ({sessions.length})</h3>
          <GlassButton variant="ghost" size="sm" onClick={handleRevokeAll}>Cerrar todas</GlassButton>
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-4">No hay sesiones activas</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-[var(--glass-border)]">
                <div>
                  <p className="text-sm font-medium">{s.device || "Dispositivo desconocido"}</p>
                  <p className="text-xs text-[var(--text-muted)]">{s.ipAddress}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--text-muted)]">
                    {s.lastActivity ? new Date(s.lastActivity).toLocaleString("es") : new Date(s.createdAt).toLocaleString("es")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
''')

# ============================================================
# FRONTEND - ADMIN USERS PAGE (Complete)
# ============================================================
w(FE, "app/admin/users/page.tsx", '''"use client";

import { useEffect, useState, useCallback } from "react";
import { DataTable, GlassButton, LoadingState, Badge, ModalGlass } from "@/components/ui";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "text-[var(--success)] bg-[var(--success)]/10 border-[var(--success)]/20",
  INACTIVE: "text-[var(--text-muted)] bg-white/5 border-[var(--glass-border)]",
  BLOCKED: "text-[var(--error)] bg-[var(--error)]/10 border-[var(--error)]/20",
  PENDING_VERIFICATION: "text-[var(--warning)] bg-[var(--warning)]/10 border-[var(--warning)]/20",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      const res = await api.get("/users", { params });
      setUsers(res.data?.data?.data || []);
      setTotal(res.data?.data?.meta?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleBlock = async (userId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/users/${userId}/block`, { reason: "Blocked by admin" });
      fetchUsers();
      setShowModal(false);
    } catch (err) { console.error(err); }
    finally { setActionLoading(false); }
  };

  const handleActivate = async (userId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/users/${userId}/activate`);
      fetchUsers();
      setShowModal(false);
    } catch (err) { console.error(err); }
    finally { setActionLoading(false); }
  };

  const columns = [
    {
      key: "email",
      label: "Email",
      render: (value: string, row: any) => (
        <div>
          <p className="text-sm font-medium">{value}</p>
          {row.username && <p className="text-xs text-[var(--text-muted)]">@{row.username}</p>}
        </div>
      ),
    },
    {
      key: "firstName",
      label: "Nombre",
      render: (value: string, row: any) => (
        <span className="text-sm">{value} {row.lastName}</span>
      ),
    },
    {
      key: "role",
      label: "Rol",
      render: (value: any) => (
        <Badge variant={value?.name === "ADMIN" ? "default" : value?.name === "DEVELOPER" ? "info" : "success"}>
          {value?.name || "N/A"}
        </Badge>
      ),
    },
    {
      key: "status",
      label: "Estado",
      render: (value: string) => (
        <span className={cn("text-xs px-2 py-0.5 rounded-full border font-medium", STATUS_STYLES[value] || "")}>
          {value?.replace("_", " ") || "N/A"}
        </span>
      ),
    },
    {
      key: "lastLoginAt",
      label: "Ultimo Acceso",
      render: (value: string) => (
        <span className="text-xs text-[var(--text-muted)]">
          {value ? new Date(value).toLocaleString("es") : "Nunca"}
        </span>
      ),
    },
    {
      key: "id",
      label: "Acciones",
      render: (value: string, row: any) => (
        <div className="flex gap-1">
          {row.status === "ACTIVE" ? (
            <button onClick={() => { setSelectedUser(row); setShowModal(true); }}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--error)]/10 text-[var(--error)] hover:bg-[var(--error)]/20 transition-colors">
              Bloquear
            </button>
          ) : (
            <button onClick={() => handleActivate(value)}
              className="px-2 py-1 text-xs rounded-lg bg-[var(--success)]/10 text-[var(--success)] hover:bg-[var(--success)]/20 transition-colors">
              Activar
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestion de Usuarios</h1>
          <p className="text-[var(--text-muted)] text-sm mt-1">
            {total} usuarios registrados
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Buscar por email, nombre..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="px-4 py-2 rounded-xl bg-white/5 border border-[var(--glass-border)] text-sm text-white focus:outline-none focus:border-[var(--accent-primary)] w-64"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={columns}
          data={users}
          total={total}
          page={page}
          limit={20}
          onPageChange={setPage}
          emptyMessage="No hay usuarios"
        />
      )}

      <ModalGlass isOpen={showModal} onClose={() => setShowModal(false)} title="Bloquear Usuario" size="sm">
        {selectedUser && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Vas a bloquear al usuario <strong>{selectedUser.email}</strong>. Sus sesiones seran cerradas.
            </p>
            <div className="flex gap-2 justify-end">
              <GlassButton variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancelar</GlassButton>
              <GlassButton variant="danger" size="sm" onClick={() => handleBlock(selectedUser.id)} disabled={actionLoading}>
                {actionLoading ? "Bloqueando..." : "Confirmar Bloqueo"}
              </GlassButton>
            </div>
          </div>
        )}
      </ModalGlass>
    </div>
  );
}
''')

# ============================================================
# FRONTEND - DEVELOPER USERS TOOLS
# ============================================================
w(FE, "app/developer/users/page.tsx", '''"use client";

import { useEffect, useState } from "react";
import { DashboardCard, LoadingState, DataTable, Badge } from "@/components/ui";
import api from "@/lib/api";

export default function DeveloperUsersPage() {
  const [stats, setStats] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"stats" | "audit">("stats");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, auditRes] = await Promise.all([
          api.get("/users/stats"),
          api.get("/audit", { params: { entity: "User", limit: 50 } }),
        ]);
        setStats(statsRes.data?.data);
        setAuditLogs(auditRes.data?.data?.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingState message="Cargando datos del sistema de usuarios..." />;

  const statusColors: Record<string, string> = {
    ACTIVE: "var(--success)", INACTIVE: "var(--text-muted)",
    BLOCKED: "var(--error)", PENDING_VERIFICATION: "var(--warning)",
  };

  const columns = [
    { key: "action", label: "Accion", render: (v: string) => <span className="text-xs font-mono">{v}</span> },
    { key: "entity", label: "Entidad", render: (v: string) => <Badge variant="default">{v}</Badge> },
    {
      key: "createdAt", label: "Fecha",
      render: (v: string) => <span className="text-xs text-[var(--text-muted)]">{new Date(v).toLocaleString("es")}</span>,
    },
    { key: "ipAddress", label: "IP", render: (v: string) => <span className="text-xs font-mono text-[var(--text-muted)]">{v || "-"}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sistema de Usuarios</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Estado del sistema de autenticacion y usuarios
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1">
        {(["stats", "audit"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              tab === t
                ? "bg-white/10 border-[var(--accent-secondary)] text-white"
                : "bg-transparent border-[var(--glass-border)] text-[var(--text-secondary)] hover:bg-white/5"
            }`}>
            {t === "stats" ? "Estadisticas" : "Logs de Autenticacion"}
          </button>
        ))}
      </div>

      {tab === "stats" && stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <DashboardCard title="Total Usuarios" value={stats.total ?? 0} icon="👥" />
            <DashboardCard title="Nuevos (7 dias)" value={stats.recentRegistrations ?? 0} icon="🆕" />
            <DashboardCard
              title="Activos"
              value={stats.byStatus?.ACTIVE ?? 0}
              icon="✅"
            />
            <DashboardCard
              title="Bloqueados"
              value={stats.byStatus?.BLOCKED ?? 0}
              icon="🚫"
            />
          </div>
          <div className="glass rounded-xl p-5">
            <h2 className="text-lg font-semibold mb-4">Distribucion por Estado</h2>
            <div className="space-y-3">
              {Object.entries(stats.byStatus || {}).map(([status, count]: [string, any]) => (
                <div key={status} className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: statusColors[status] || "var(--text-muted)" }}
                  />
                  <span className="text-sm flex-1 capitalize">{status.replace("_", " ")}</span>
                  <span className="text-sm font-medium">{count}</span>
                  <div className="w-32 h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (count / (stats.total || 1)) * 100)}%`,
                        background: statusColors[status] || "var(--text-muted)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "audit" && (
        <DataTable
          columns={columns}
          data={auditLogs}
          total={auditLogs.length}
          page={1}
          limit={50}
          emptyMessage="No hay logs de autenticacion"
        />
      )}
    </div>
  );
}
''')

print("\\n=== Sprint 1.3 generation complete ===")