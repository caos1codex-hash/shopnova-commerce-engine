import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateSettingDto, UpdateSettingDto, BulkUpdateSettingDto } from './dto';
import { SettingType } from '@prisma/client';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private prisma: PrismaService,
  ) {}

  async findAll(group?: string) {
    const where = group ? { group } : {};
    return this.prisma.setting.findMany({
      where,
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });
  }

  async findPublic() {
    return this.prisma.setting.findMany({
      where: { isPublic: true },
      select: { key: true, value: true, type: true, group: true, label: true },
    });
  }

  async findByKey(key: string) {
    const setting = await this.prisma.setting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException(`Setting '${key}' not found`);
    return setting;
  }

  async create(dto: CreateSettingDto, userId?: string) {
    const setting = await this.prisma.setting.create({ data: dto });

    await this.prisma.auditLog.create({
      data: {
        action: 'CREATE_SETTING',
        entity: 'Setting',
        entityId: setting.id,
        newValue: { ...dto } as any,
        userId,
      },
    });

    this.logger.log(`Setting created: ${dto.key}`);
    return setting;
  }

  async update(key: string, dto: UpdateSettingDto, userId?: string) {
    const old = await this.findByKey(key);
    const setting = await this.prisma.setting.update({ where: { key }, data: dto });

    await this.prisma.auditLog.create({
      data: {
        action: 'UPDATE_SETTING',
        entity: 'Setting',
        entityId: setting.id,
        oldValue: { key: old.key, value: old.value },
        newValue: { key, ...dto },
        userId,
      },
    });

    this.logger.log(`Setting updated: ${key}`);
    return setting;
  }

  async bulkUpdate(dto: BulkUpdateSettingDto, userId?: string) {
    const results = [];
    for (const item of dto.settings) {
      const old = await this.prisma.setting.findUnique({ where: { key: item.key } });
      const result = await this.prisma.setting.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value, label: item.key, type: SettingType.TEXT },
      });
      results.push(result);

      await this.prisma.auditLog.create({
        data: {
          action: 'BULK_UPDATE_SETTING',
          entity: 'Setting',
          entityId: result.id,
          oldValue: old ? { value: old.value } : undefined,
          newValue: { key: item.key, value: item.value },
          userId,
        },
      });
    }

    this.logger.log(`Bulk updated ${results.length} settings`);
    return results;
  }

  async getSettingValue(key: string, defaultValue?: string): Promise<string> {
    try {
      const setting = await this.findByKey(key);
      return setting.value;
    } catch {
      return defaultValue || '';
    }
  }

  async getSettingNumber(key: string, defaultValue: number = 0): Promise<number> {
    const value = await this.getSettingValue(key);
    const num = parseFloat(value);
    return isNaN(num) ? defaultValue : num;
  }

  async getGroups() {
    const result = await this.prisma.setting.groupBy({
      by: ['group'],
      _count: { key: true },
      orderBy: { group: 'asc' },
    });
    return result;
  }
}
