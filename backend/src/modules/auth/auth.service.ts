import {
  Injectable, ConflictException, UnauthorizedException,
  Logger, BadRequestException, NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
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
  async register(dto: RegisterDto, req?: Request): Promise<AuthResponseDto> {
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
  async login(dto: LoginDto, req?: Request): Promise<AuthResponseDto> {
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

    if (user.status === 'PENDING_VERIFICATION') {
      await this.logFailedAuth(dto.email, req, user.id);
      throw new UnauthorizedException('Please verify your email first');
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
  async logout(userId: string, token?: string, req?: Request) {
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

  async updateProfile(userId: string, dto: UpdateProfileDto, req?: Request) {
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
  async changePassword(userId: string, dto: ChangePasswordDto, req?: Request) {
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
  async forgotPassword(dto: ForgotPasswordDto, req?: Request) {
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
  async resetPassword(dto: ResetPasswordDto, req?: Request) {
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
  async verifyEmail(token: string, req?: Request) {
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
  async validateGoogleUser(googleProfile: any, req?: Request): Promise<AuthResponseDto> {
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
  private async createUserSession(userId: string, req?: Request) {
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

  private async logFailedAuth(email: string, req?: Request, userId?: string) {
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
    const match = duration.match(/^(\d+)([dhms])$/);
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

  private async generateTokens(user: any, req?: Request): Promise<AuthResponseDto> {
    const permissions = user.role?.permissions?.map((rp: any) => rp.permission?.name) || [];

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.secret')!,
        expiresIn: (this.config.get<string>('jwt.expiresIn') ?? '24h') as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.refreshSecret')!,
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
