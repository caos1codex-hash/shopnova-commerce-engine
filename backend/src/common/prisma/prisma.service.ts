import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error', 'warn'],
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connected successfully');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV !== 'production') {
      const tablenames = await this.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public'`;
      for (const { tablename } of tablenames as { tablename: string }[]) {
        if (tablename !== '_prisma_migrations') {
          try {
            await this.$executeRaw`TRUNCATE TABLE "public"."${tablename}" CASCADE`;
          } catch (e) {
            this.logger.error(`Failed to truncate table ${tablename}: ${e}`);
          }
        }
      }
    }
  }
}