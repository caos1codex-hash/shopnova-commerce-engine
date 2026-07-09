import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuerySystemLogDto, CreateSystemLogDto, ClearLogsDto } from './dto';
import { LogType, Prisma } from '@prisma/client';

@Injectable()
export class SystemLogsService {
  private readonly logger = new Logger(SystemLogsService.name);

  constructor(private prisma: PrismaService) {}

  async log(
    level: LogType,
    message: string,
    module?: string,
    metadata?: any,
    userId?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      await this.prisma.systemLog.create({
        data: { level, message, module, metadata, userId, ipAddress, userAgent },
      });
    } catch (error) {
      this.logger.error(`Failed to persist system log: ${error.message}`);
    }
  }

  async findAll(query: QuerySystemLogDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const { level, module, fromDate, toDate, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SystemLogWhereInput = {};
    if (level) where.level = level;
    if (module) where.module = { contains: module, mode: 'insensitive' };
    if (search) where.message = { contains: search, mode: 'insensitive' };
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = new Date(fromDate);
      if (toDate) where.createdAt.lte = new Date(toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.systemLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy as string]: sortOrder as Prisma.SortOrder },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.systemLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getStats() {
    const [total, todayCount, byLevel] = await Promise.all([
      this.prisma.systemLog.count(),
      this.prisma.systemLog.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
      this.prisma.systemLog.groupBy({ by: ['level'], _count: { id: true } }),
    ]);

    const levelCounts: Record<string, number> = {};
    for (const item of byLevel) {
      levelCounts[item.level] = item._count.id;
    }

    return { total, todayCount, byLevel: levelCounts };
  }

  async clearLogs(dto: ClearLogsDto) {
    const where: Prisma.SystemLogWhereInput = {};
    if (dto.level) where.level = dto.level;
    if (dto.olderThanDays) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - dto.olderThanDays);
      where.createdAt = { lt: cutoff };
    }

    const result = await this.prisma.systemLog.deleteMany({ where });
    return { deleted: result.count };
  }
}
