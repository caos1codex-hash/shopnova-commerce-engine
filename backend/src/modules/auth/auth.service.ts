import { Injectable, ConflictException, UnauthorizedException, Logger, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RegisterDto, LoginDto, AuthResponseDto } from './dto';
import { JwtPayload } from '../../common/interfaces';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const clientRole = await this.prisma.role.findFirst({ where: { name: 'CLIENT' } });
    if (!clientRole) throw new Error('CLIENT role not found. Run database seed first.');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        roleId: clientRole.id,
      },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    return this.generateTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.generateTokens(user);
  }

  async refreshToken(userId: string): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('User not found');
    return this.generateTokens(user);
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, emailVerified: true,
        lastLoginAt: true, roleId: true,
        role: {
          select: {
            name: true,
            description: true,
            permissions: {
              select: { permission: { select: { name: true, module: true, description: true } } },
            },
          },
        },
        createdAt: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');

    const permissions = user.role.permissions.map((rp: any) => rp.permission);

    return {
      ...user,
      role: {
        name: user.role.name,
        description: user.role.description,
      },
      permissions,
    };
  }

  async validateGoogleUser(googleProfile: any): Promise<AuthResponseDto> {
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

      const randomPassword = await bcrypt.hash(Math.random().toString(36), 12);

      user = await this.prisma.user.create({
        data: {
          email: googleProfile.email,
          firstName: googleProfile.firstName,
          lastName: googleProfile.lastName,
          avatarUrl: googleProfile.avatarUrl,
          emailVerified: true,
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
    }

    return this.generateTokens(user);
  }

  private async generateTokens(user: any): Promise<AuthResponseDto> {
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
