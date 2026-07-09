import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { QueryAuditLogDto, CreateAuditLogDto } from './dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { RequirePermissions, CurrentUser } from '../../common/decorators';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Query audit logs with filters' })
  @RequirePermissions('audit.view')
  findAll(@Query() query: QueryAuditLogDto) {
    return this.auditService.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get audit log statistics' })
  @RequirePermissions('audit.view')
  getStats() {
    return this.auditService.getStats();
  }

  @Get('entity/:entity/:entityId')
  @ApiOperation({ summary: 'Get audit history for a specific entity' })
  @RequirePermissions('audit.view')
  findByEntity(@Param('entity') entity: string, @Param('entityId') entityId: string) {
    return this.auditService.findByEntity(entity, entityId);
  }

  @Post()
  @ApiOperation({ summary: 'Create audit log entry (internal use)' })
  @RequirePermissions('system.diagnostics')
  create(
    @Body() dto: CreateAuditLogDto,
    @CurrentUser('id') userId: string,
    @Req() req: any,
  ) {
    return this.auditService.create({
      ...dto,
      userId,
      ipAddress: req.ip || req.connection?.remoteAddress,
      userAgent: req.headers['user-agent'],
    });
  }
}

import { Param } from '@nestjs/common';
