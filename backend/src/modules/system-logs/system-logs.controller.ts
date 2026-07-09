import { Controller, Get, Post, Delete, Body, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemLogsService } from './system-logs.service';
import { QuerySystemLogDto, CreateSystemLogDto, ClearLogsDto } from './dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { RequirePermissions, CurrentUser } from '../../common/decorators';

@ApiTags('system-logs')
@ApiBearerAuth()
@Controller('system-logs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SystemLogsController {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  @Get()
  @ApiOperation({ summary: 'Query system logs with filters' })
  @RequirePermissions('system.logs')
  findAll(@Query() query: QuerySystemLogDto) {
    return this.systemLogsService.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get system log statistics' })
  @RequirePermissions('system.logs')
  getStats() {
    return this.systemLogsService.getStats();
  }

  @Post()
  @ApiOperation({ summary: 'Create system log entry' })
  @RequirePermissions('system.diagnostics')
  create(
    @Body() dto: CreateSystemLogDto,
    @CurrentUser('id') userId: string,
    @Req() req: any,
  ) {
    return this.systemLogsService.log(
      dto.level,
      dto.message,
      dto.module,
      dto.metadata,
      userId,
      req.ip || req.connection?.remoteAddress,
      req.headers['user-agent'],
    );
  }

  @Delete()
  @ApiOperation({ summary: 'Clear system logs' })
  @RequirePermissions('system.logs_clear')
  clearLogs(@Body() dto: ClearLogsDto) {
    return this.systemLogsService.clearLogs(dto);
  }
}
