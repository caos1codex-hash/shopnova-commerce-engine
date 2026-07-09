import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateSettingDto, UpdateSettingDto, BulkUpdateSettingDto } from './dto';
import { SettingType } from '@prisma/client';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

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

  async create(dto: CreateSettingDto) {
    return this.prisma.setting.create({ data: dto });
  }

  async update(key: string, dto: UpdateSettingDto) {
    await this.findByKey(key);
    return this.prisma.setting.update({ where: { key }, data: dto });
  }

  async bulkUpdate(dto: BulkUpdateSettingDto) {
    const results = [];
    for (const item of dto.settings) {
      const result = await this.prisma.setting.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: { key: item.key, value: item.value, label: item.key, type: SettingType.TEXT },
      });
      results.push(result);
    }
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
}
