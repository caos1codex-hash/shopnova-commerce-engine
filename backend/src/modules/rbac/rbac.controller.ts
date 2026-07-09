import {
  Controller, Get, Post, Put, Delete, Param, Body, Query,
  UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RbacService } from './rbac.service';
import { CreateRoleDto, UpdateRoleDto, AssignPermissionsDto, CreatePermissionDto } from './dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { RequirePermissions, CurrentUser } from '../../common/decorators';

@ApiTags('rbac')
@ApiBearerAuth()
@Controller('rbac')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  // ─── ROLES ──────────────────────────────────────────────

  @Get('roles')
  @ApiOperation({ summary: 'List all roles with permissions' })
  @RequirePermissions('roles.view')
  findAllRoles() {
    return this.rbacService.findAllRoles();
  }

  @Get('roles/:id')
  @ApiOperation({ summary: 'Get role by ID' })
  @RequirePermissions('roles.view')
  findRole(@Param('id') id: string) {
    return this.rbacService.findRoleById(id);
  }

  @Post('roles')
  @ApiOperation({ summary: 'Create a new role' })
  @RequirePermissions('roles.manage')
  createRole(@Body() dto: CreateRoleDto) {
    return this.rbacService.createRole(dto);
  }

  @Put('roles/:id')
  @ApiOperation({ summary: 'Update a role' })
  @RequirePermissions('roles.manage')
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.rbacService.updateRole(id, dto);
  }

  @Delete('roles/:id')
  @ApiOperation({ summary: 'Delete a non-system role' })
  @RequirePermissions('roles.manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteRole(@Param('id') id: string) {
    return this.rbacService.deleteRole(id);
  }

  @Put('roles/:id/permissions')
  @ApiOperation({ summary: 'Assign permissions to a role' })
  @RequirePermissions('permissions.manage')
  assignPermissions(@Param('id') id: string, @Body() dto: AssignPermissionsDto) {
    return this.rbacService.assignPermissions(id, dto.permissionNames);
  }

  // ─── PERMISSIONS ────────────────────────────────────────

  @Get('permissions')
  @ApiOperation({ summary: 'List all permissions' })
  @RequirePermissions('permissions.view')
  findAllPermissions(@Query('module') module?: string) {
    return this.rbacService.findAllPermissions(module);
  }

  @Get('permissions/modules')
  @ApiOperation({ summary: 'Get permission groups by module' })
  @RequirePermissions('permissions.view')
  getModules() {
    return this.rbacService.getPermissionModules();
  }

  @Get('permissions/:id')
  @ApiOperation({ summary: 'Get permission by ID' })
  @RequirePermissions('permissions.view')
  findPermission(@Param('id') id: string) {
    return this.rbacService.findPermissionById(id);
  }

  @Post('permissions')
  @ApiOperation({ summary: 'Create a new permission' })
  @RequirePermissions('permissions.manage')
  createPermission(@Body() dto: CreatePermissionDto) {
    return this.rbacService.createPermission(dto);
  }

  @Delete('permissions/:id')
  @ApiOperation({ summary: 'Delete a permission' })
  @RequirePermissions('permissions.manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  deletePermission(@Param('id') id: string) {
    return this.rbacService.deletePermission(id);
  }

  // ─── CURRENT USER ───────────────────────────────────────

  @Get('me/permissions')
  @ApiOperation({ summary: 'Get current user permissions' })
  getMyPermissions(@CurrentUser('id') userId: string) {
    return this.rbacService.getUserPermissions(userId);
  }
}
