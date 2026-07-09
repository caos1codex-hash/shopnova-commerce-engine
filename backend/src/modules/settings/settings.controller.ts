import { Controller, Get, Put, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { CreateSettingDto, UpdateSettingDto, BulkUpdateSettingDto } from './dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { Public, RequirePermissions, CurrentUser } from '../../common/decorators';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Get public settings (no auth required)' })
  findPublic() {
    return this.settingsService.findPublic();
  }

  @Get('groups')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get setting groups' })
  getGroups() {
    return this.settingsService.getGroups();
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'List all settings (admin)' })
  findAll(@Query('group') group?: string) {
    return this.settingsService.findAll(group);
  }

  @Get(':key')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.view')
  @ApiOperation({ summary: 'Get setting by key' })
  findByKey(@Param('key') key: string) {
    return this.settingsService.findByKey(key);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.manage')
  @ApiOperation({ summary: 'Create setting' })
  create(@Body() dto: CreateSettingDto, @CurrentUser('id') userId: string) {
    return this.settingsService.create(dto, userId);
  }

  @Put(':key')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.update')
  @ApiOperation({ summary: 'Update setting' })
  update(@Param('key') key: string, @Body() dto: UpdateSettingDto, @CurrentUser('id') userId: string) {
    return this.settingsService.update(key, dto, userId);
  }

  @Post('bulk')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('settings.update')
  @ApiOperation({ summary: 'Bulk update settings' })
  bulkUpdate(@Body() dto: BulkUpdateSettingDto, @CurrentUser('id') userId: string) {
    return this.settingsService.bulkUpdate(dto, userId);
  }
}
