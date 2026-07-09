import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private prisma: PrismaService) {}

  async check() {
    const start = Date.now();
    let dbStatus = 'ok';
    try {
      await this.prisma.$queryRaw\`SELECT 1\`;
    } catch (e) {
      dbStatus = 'error';
    }
    const dbResponseTime = Date.now() - start;

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      services: {
        database: { status: dbStatus, responseTime: `${dbResponseTime}ms` },
        api: { status: 'ok' },
      },
    };
  }
}
