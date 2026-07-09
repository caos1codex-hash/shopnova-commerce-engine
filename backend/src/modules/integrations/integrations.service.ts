import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateIntegrationDto } from './dto';
import { IntegrationProvider, IntegrationStatus } from '@prisma/client';

@Injectable()
export class IntegrationsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateIntegrationDto) {
    return this.prisma.integration.create({
      data: {
        ...dto,
        status: IntegrationStatus.PENDING_SETUP,
      },
    });
  }

  async findAll() {
    return this.prisma.integration.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const integration = await this.prisma.integration.findUnique({
      where: { id },
      include: { products: { take: 20 } },
    });
    if (!integration) throw new NotFoundException('Integration not found');
    return integration;
  }

  async update(id: string, data: any) {
    await this.findOne(id);
    return this.prisma.integration.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.integration.delete({ where: { id } });
  }

  async sync(id: string) {
    const integration = await this.findOne(id);
    if (integration.status !== IntegrationStatus.ACTIVE) {
      throw new BadRequestException('Integration must be active to sync');
    }
    // eBay sync will be implemented when the eBay API integration is built
    await this.prisma.integration.update({
      where: { id },
      data: { lastSyncAt: new Date() },
    });
    return { message: `Sync initiated for ${integration.provider} integration`, lastSyncAt: new Date() };
  }

  async getIntegrationProducts(id: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.externalProduct.findMany({
        where: { integrationId: id },
        skip, take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.externalProduct.count({ where: { integrationId: id } }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / (limit ?? 20)) } };
  }
}
