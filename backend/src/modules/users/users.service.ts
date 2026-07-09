import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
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
    const user = await this.prisma.user.findUnique({ where: { id }, include: { role: true } });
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
