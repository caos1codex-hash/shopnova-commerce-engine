import { Controller, Get, Post, Patch, Delete, Param, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IntegrationsService } from './integrations.service';
import { CreateIntegrationDto, UpdateIntegrationDto } from './dto';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { Roles } from '../../common/decorators';

@ApiTags('integrations')
@ApiBearerAuth()
@Controller('integrations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get()
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'List all integrations' })
  findAll() {
    return this.integrationsService.findAll();
  }

  @Get(':id')
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Get integration details' })
  findOne(@Param('id') id: string) {
    return this.integrationsService.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Create integration' })
  create(@Body() dto: CreateIntegrationDto) {
    return this.integrationsService.create(dto);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Update integration' })
  update(@Param('id') id: string, @Body() dto: UpdateIntegrationDto) {
    return this.integrationsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Delete integration' })
  remove(@Param('id') id: string) {
    return this.integrationsService.remove(id);
  }

  @Post(':id/sync')
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Trigger integration sync' })
  sync(@Param('id') id: string) {
    return this.integrationsService.sync(id);
  }

  @Get(':id/products')
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'Get integration products' })
  getProducts(@Param('id') id: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.integrationsService.getIntegrationProducts(id, parseInt(page || '1'), parseInt(limit || '20'));
  }
}
