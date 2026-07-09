#!/usr/bin/env python3
"""Generate all backend files for Sprint 1.2 - RBAC, Audit, System Logs"""
import os

BASE = "/home/z/my-project/shopnova-commerce-engine/backend/src"

def write_file(rel_path, content):
    full = os.path.join(BASE, rel_path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        f.write(content)
    print(f"  [BE] {rel_path}")

# ============================================================
# 1. PERMISSIONS DECORATOR
# ============================================================
write_file("common/decorators/permissions.decorator.ts", '''import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
''')

# ============================================================
# 2. PERMISSIONS GUARD
# ============================================================
write_file("common/guards/permissions.guard.ts", '''import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check role-based access first
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Check permission-based access
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If neither role nor permission is specified, allow
    if ((!requiredRoles || requiredRoles.length === 0) &&
        (!requiredPermissions || requiredPermissions.length === 0)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return false;

    // Role check
    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(user.role)) {
        throw new ForbiddenException('Insufficient role access');
      }
    }

    // Permission check
    if (requiredPermissions && requiredPermissions.length > 0) {
      const roleWithPermissions = await this.prisma.role.findUnique({
        where: { name: user.role },
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });

      if (!roleWithPermissions) return false;

      const userPermissions = roleWithPermissions.permissions.map(
        (rp) => rp.permission.name,
      );

      const hasAll = requiredPermissions.every((p) =>
        userPermissions.includes(p),
      );

      if (!hasAll) {
        throw new ForbiddenException(
          `Missing required permissions: ${requiredPermissions.filter(p => !userPermissions.includes(p)).join(', ')}`,
        );
      }
    }

    return true;
  }
}
''')

# ============================================================
# 3. UPDATE DECORATORS INDEX
# ============================================================
write_file("common/decorators/index.ts", '''export { Public } from './public.decorator';
export { Roles, ROLES_KEY } from './roles.decorator';
export { CurrentUser } from './current-user.decorator';
export { RequirePermissions, PERMISSIONS_KEY } from './permissions.decorator';
''')

# ============================================================
# 4. UPDATE GUARDS INDEX
# ============================================================
write_file("common/guards/index.ts", '''export { JwtAuthGuard } from './jwt-auth.guard';
export { LocalAuthGuard } from './local-auth.guard';
export { RolesGuard } from './roles.guard';
export { PermissionsGuard } from './permissions.guard';
''')

# ============================================================
# 5. RBAC MODULE
# ============================================================
write_file("modules/rbac/dto/index.ts", '''export { CreateRoleDto } from './create-role.dto';
export { UpdateRoleDto } from './update-role.dto';
export { AssignPermissionsDto } from './assign-permissions.dto';
export { CreatePermissionDto } from './create-permission.dto';
''')

write_file("modules/rbac/dto/create-role.dto.ts", '''import { IsString, IsOptional, IsArray, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'EDITOR', description: 'Unique role name' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Content editor role' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isSystem?: boolean;

  @ApiPropertyOptional({ example: ['products.view', 'products.update'], description: 'Permission names to assign' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}
''')

write_file("modules/rbac/dto/update-role.dto.ts", '''import { IsString, IsOptional, IsArray, IsBoolean, IsEmpty } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Content editor role' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isSystem?: boolean;
}
''')

write_file("modules/rbac/dto/assign-permissions.dto.ts", '''import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionsDto {
  @ApiProperty({ example: ['products.create', 'products.delete'], description: 'Permission names to assign' })
  @IsArray()
  @IsString({ each: true })
  permissionNames: string[];
}
''')

write_file("modules/rbac/dto/create-permission.dto.ts", '''import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePermissionDto {
  @ApiProperty({ example: 'products.publish' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Publish products to store' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'products' })
  @IsString()
  module: string;
}
''')

write_file("modules/rbac/rbac.service.ts", '''import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateRoleDto, UpdateRoleDto, AssignPermissionsDto, CreatePermissionDto } from './dto';

@Injectable()
export class RbacService {
  constructor(private prisma: PrismaService) {}

  // ─── ROLES ────────────────────────────────────────────────

  async findAllRoles() {
    return this.prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findRoleById(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
    if (!role) throw new NotFoundException(`Role '${id}' not found`);
    return role;
  }

  async findRoleByName(name: string) {
    const role = await this.prisma.role.findUnique({
      where: { name },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
    if (!role) throw new NotFoundException(`Role '${name}' not found`);
    return role;
  }

  async createRole(dto: CreateRoleDto) {
    const existing = await this.prisma.role.findUnique({ where: { name: dto.name } });
    if (existing) throw new ConflictException(`Role '${dto.name}' already exists`);

    const role = await this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        isSystem: dto.isSystem ?? false,
      },
    });

    // Assign permissions if provided
    if (dto.permissions && dto.permissions.length > 0) {
      await this.assignPermissions(role.id, dto.permissions);
    }

    return this.findRoleById(role.id);
  }

  async updateRole(id: string, dto: UpdateRoleDto) {
    await this.findRoleById(id);
    if (dto.isSystem !== undefined) {
      const role = await this.prisma.role.findUnique({ where: { id } });
      if (role?.isSystem && !dto.isSystem) {
        throw new BadRequestException('Cannot remove system flag from system roles');
      }
    }
    return this.prisma.role.update({
      where: { id },
      data: {
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.isSystem !== undefined && { isSystem: dto.isSystem }),
      },
      include: { permissions: { include: { permission: true } } },
    });
  }

  async deleteRole(id: string) {
    const role = await this.findRoleById(id);
    if (role.isSystem) throw new BadRequestException('Cannot delete system roles');
    const userCount = await this.prisma.user.count({ where: { roleId: id } });
    if (userCount > 0) throw new BadRequestException(`Cannot delete role with ${userCount} assigned users`);
    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    return this.prisma.role.delete({ where: { id } });
  }

  async assignPermissions(roleId: string, permissionNames: string[]) {
    const role = await this.findRoleById(roleId);

    const permissions = await this.prisma.permission.findMany({
      where: { name: { in: permissionNames } },
    });

    if (permissions.length !== permissionNames.length) {
      const found = permissions.map(p => p.name);
      const missing = permissionNames.filter(n => !found.includes(n));
      throw new NotFoundException(`Permissions not found: ${missing.join(', ')}`);
    }

    // Delete existing and create new
    await this.prisma.rolePermission.deleteMany({ where: { roleId } });

    await this.prisma.rolePermission.createMany({
      data: permissions.map((p) => ({ roleId, permissionId: p.id })),
    });

    return this.findRoleById(roleId);
  }

  // ─── PERMISSIONS ─────────────────────────────────────────

  async findAllPermissions(module?: string) {
    const where = module ? { module } : {};
    return this.prisma.permission.findMany({
      where,
      orderBy: [{ module: 'asc' }, { name: 'asc' }],
    });
  }

  async findPermissionById(id: string) {
    const perm = await this.prisma.permission.findUnique({ where: { id } });
    if (!perm) throw new NotFoundException(`Permission '${id}' not found`);
    return perm;
  }

  async findPermissionByName(name: string) {
    const perm = await this.prisma.permission.findUnique({ where: { name } });
    if (!perm) throw new NotFoundException(`Permission '${name}' not found`);
    return perm;
  }

  async createPermission(dto: CreatePermissionDto) {
    const existing = await this.prisma.permission.findUnique({ where: { name: dto.name } });
    if (existing) throw new ConflictException(`Permission '${dto.name}' already exists`);
    return this.prisma.permission.create({ data: dto });
  }

  async deletePermission(id: string) {
    await this.findPermissionById(id);
    await this.prisma.rolePermission.deleteMany({ where: { permissionId: id } });
    return this.prisma.permission.delete({ where: { id } });
  }

  async getPermissionModules() {
    const result = await this.prisma.permission.groupBy({
      by: ['module'],
      _count: { name: true },
      orderBy: { module: 'asc' },
    });
    return result;
  }

  // ─── USER PERMISSIONS ────────────────────────────────────

  async getUserPermissions(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return {
      role: user.role.name,
      permissions: user.role.permissions.map((rp) => rp.permission.name),
    };
  }
}
''')

write_file("modules/rbac/rbac.controller.ts", '''import {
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
''')

write_file("modules/rbac/rbac.module.ts", '''import { Module } from '@nestjs/common';
import { RbacController } from './rbac.controller';
import { RbacService } from './rbac.service';

@Module({
  controllers: [RbacController],
  providers: [RbacService],
  exports: [RbacService],
})
export class RbacModule {}
''')

# ============================================================
# 6. AUDIT LOG MODULE
# ============================================================
write_file("modules/audit/dto/index.ts", '''export { QueryAuditLogDto } from './query-audit-log.dto';
export { CreateAuditLogDto } from './create-audit-log.dto';
''')

write_file("modules/audit/dto/query-audit-log.dto.ts", '''import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryAuditLogDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'UPDATE_SETTING' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ example: 'Setting' })
  @IsOptional()
  @IsString()
  entity?: string;

  @ApiPropertyOptional({ example: 'user-uuid' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsString()
  fromDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsOptional()
  @IsString()
  toDate?: string;
}
''')

write_file("modules/audit/dto/create-audit-log.dto.ts", '''import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAuditLogDto {
  @ApiProperty({ example: 'UPDATE_SETTING' })
  @IsString()
  action: string;

  @ApiProperty({ example: 'Setting' })
  @IsString()
  entity: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  oldValue?: any;

  @ApiPropertyOptional()
  @IsOptional()
  newValue?: any;

  @ApiPropertyOptional()
  @IsOptional()
  details?: any;
}
''')

write_file("modules/audit/audit.service.ts", '''import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QueryAuditLogDto, CreateAuditLogDto } from './dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  async create(data: CreateAuditLogDto & { userId?: string; ipAddress?: string; userAgent?: string }) {
    try {
      return await this.prisma.auditLog.create({ data });
    } catch (error) {
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }

  async findAll(query: QueryAuditLogDto) {
    const { page, limit, sortBy, sortOrder, action, entity, userId, fromDate, toDate } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {};
    if (action) where.action = { contains: action, mode: 'insensitive' };
    if (entity) where.entity = { contains: entity, mode: 'insensitive' };
    if (userId) where.userId = userId;
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = new Date(fromDate);
      if (toDate) where.createdAt.lte = new Date(toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true, role: { select: { name: true } } } },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByEntity(entity: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { entity, entityId },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      take: 50,
    });
  }

  async getStats() {
    const [total, todayCount, topActions, topEntities] = await Promise.all([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
      this.prisma.auditLog.groupBy({ by: ['action'], _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
      this.prisma.auditLog.groupBy({ by: ['entity'], _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
    ]);

    return { total, todayCount, topActions, topEntities };
  }
}
''')

write_file("modules/audit/audit.controller.ts", '''import { Controller, Get, Post, Body, Query, UseGuards, Req } from '@nestjs/common';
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
''')

write_file("modules/audit/audit.module.ts", '''import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

@Module({
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
''')

# ============================================================
# 7. SYSTEM LOGS MODULE
# ============================================================
write_file("modules/system-logs/dto/index.ts", '''export { QuerySystemLogDto } from './query-system-log.dto';
export { CreateSystemLogDto } from './create-system-log.dto';
export { ClearLogsDto } from './clear-logs.dto';
''')

write_file("modules/system-logs/dto/query-system-log.dto.ts", '''import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QuerySystemLogDto extends PaginationDto {
  @ApiPropertyOptional({ enum: LogType, example: 'ERROR' })
  @IsOptional()
  @IsEnum(LogType)
  level?: LogType;

  @ApiPropertyOptional({ example: 'auth' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsString()
  fromDate?: string;

  @ApiPropertyOptional({ example: '2025-12-31' })
  @IsOptional()
  @IsString()
  toDate?: string;

  @ApiPropertyOptional({ example: 'error keyword' })
  @IsOptional()
  @IsString()
  search?: string;
}
''')

write_file("modules/system-logs/dto/create-system-log.dto.ts", '''import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';

export class CreateSystemLogDto {
  @ApiProperty({ enum: LogType, example: 'ERROR' })
  @IsEnum(LogType)
  level: LogType;

  @ApiProperty({ example: 'Connection to database failed' })
  @IsString()
  message: string;

  @ApiPropertyOptional({ example: 'database' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: any;
}
''')

write_file("modules/system-logs/dto/clear-logs.dto.ts", '''import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LogType } from '@prisma/client';

export class ClearLogsDto {
  @ApiPropertyOptional({ enum: LogType, description: 'Only clear logs of this level' })
  @IsOptional()
  @IsEnum(LogType)
  level?: LogType;

  @ApiProperty({ example: 30, description: 'Clear logs older than N days' })
  @IsOptional()
  olderThanDays?: number;
}
''')

write_file("modules/system-logs/system-logs.service.ts", '''import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QuerySystemLogDto, CreateSystemLogDto, ClearLogsDto } from './dto';
import { LogType, Prisma } from '@prisma/client';

@Injectable()
export class SystemLogsService {
  private readonly logger = new Logger(SystemLogsService.name);

  constructor(private prisma: PrismaService) {}

  async log(
    level: LogType,
    message: string,
    module?: string,
    metadata?: any,
    userId?: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    try {
      await this.prisma.systemLog.create({
        data: { level, message, module, metadata, userId, ipAddress, userAgent },
      });
    } catch (error) {
      this.logger.error(`Failed to persist system log: ${error.message}`);
    }
  }

  async findAll(query: QuerySystemLogDto) {
    const { page, limit, sortBy, sortOrder, level, module, fromDate, toDate, search } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SystemLogWhereInput = {};
    if (level) where.level = level;
    if (module) where.module = { contains: module, mode: 'insensitive' };
    if (search) where.message = { contains: search, mode: 'insensitive' };
    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = new Date(fromDate);
      if (toDate) where.createdAt.lte = new Date(toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.systemLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.systemLog.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getStats() {
    const [total, todayCount, byLevel] = await Promise.all([
      this.prisma.systemLog.count(),
      this.prisma.systemLog.count({
        where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      }),
      this.prisma.systemLog.groupBy({ by: ['level'], _count: { id: true } }),
    ]);

    const levelCounts: Record<string, number> = {};
    for (const item of byLevel) {
      levelCounts[item.level] = item._count.id;
    }

    return { total, todayCount, byLevel: levelCounts };
  }

  async clearLogs(dto: ClearLogsDto) {
    const where: Prisma.SystemLogWhereInput = {};
    if (dto.level) where.level = dto.level;
    if (dto.olderThanDays) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - dto.olderThanDays);
      where.createdAt = { lt: cutoff };
    }

    const result = await this.prisma.systemLog.deleteMany({ where });
    return { deleted: result.count };
  }
}
''')

write_file("modules/system-logs/system-logs.controller.ts", '''import { Controller, Get, Post, Delete, Body, Query, UseGuards, Req } from '@nestjs/common';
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
''')

write_file("modules/system-logs/system-logs.module.ts", '''import { Module, Global } from '@nestjs/common';
import { SystemLogsController } from './system-logs.controller';
import { SystemLogsService } from './system-logs.service';

@Global()
@Module({
  controllers: [SystemLogsController],
  providers: [SystemLogsService],
  exports: [SystemLogsService],
})
export class SystemLogsModule {}
''')

# ============================================================
# 8. UPDATE APP MODULE
# ============================================================
write_file("app.module.ts", '''import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProductsModule } from './modules/products/products.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { OrdersModule } from './modules/orders/orders.module';
import { CartModule } from './modules/cart/cart.module';
import { SettingsModule } from './modules/settings/settings.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { HealthModule } from './modules/health/health.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { AuditModule } from './modules/audit/audit.module';
import { SystemLogsModule } from './modules/system-logs/system-logs.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    CategoriesModule,
    OrdersModule,
    CartModule,
    SettingsModule,
    IntegrationsModule,
    HealthModule,
    RbacModule,
    AuditModule,
    SystemLogsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
''')

# ============================================================
# 9. UPDATE MAIN.TS - Add Swagger tags
# ============================================================
write_file("main.ts", '''import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true,
  });

  // Global prefix
  app.setGlobalPrefix('api');

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global filters
  app.useGlobalFilters(new PrismaExceptionFilter(), new HttpExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor(), new TransformInterceptor());

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('ShopNova Commerce Engine API')
    .setDescription('Professional e-commerce platform API documentation - Sprint 1.2')
    .setVersion('1.2')
    .addBearerAuth()
    .addTag('auth', 'Autenticacion y autorizacion')
    .addTag('users', 'Gestion de usuarios')
    .addTag('products', 'Catalogo de productos')
    .addTag('categories', 'Categorias de productos')
    .addTag('orders', 'Gestion de pedidos')
    .addTag('cart', 'Carrito de compras')
    .addTag('settings', 'Configuracion del sistema')
    .addTag('integrations', 'Integraciones externas (eBay, Amazon, etc.)')
    .addTag('rbac', 'Roles y permisos (RBAC)')
    .addTag('audit', 'Logs de auditoria')
    .addTag('system-logs', 'Logs del sistema')
    .addTag('health', 'Verificacion de estado')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`ShopNova API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}

bootstrap();
''')

# ============================================================
# 10. UPDATE AUTH SERVICE - include permissions in response
# ============================================================
write_file("modules/auth/auth.service.ts", '''import { Injectable, ConflictException, UnauthorizedException, Logger, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RegisterDto, LoginDto, AuthResponseDto } from './dto';
import { JwtPayload } from '../../common/interfaces';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const clientRole = await this.prisma.role.findFirst({ where: { name: 'CLIENT' } });
    if (!clientRole) throw new Error('CLIENT role not found. Run database seed first.');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        roleId: clientRole.id,
      },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    return this.generateTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.generateTokens(user);
  }

  async refreshToken(userId: string): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('User not found');
    return this.generateTokens(user);
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, emailVerified: true,
        lastLoginAt: true, roleId: true,
        role: {
          select: {
            name: true,
            description: true,
            permissions: {
              select: { permission: { select: { name: true, module: true, description: true } } },
            },
          },
        },
        createdAt: true,
      },
    });
    if (!user) throw new UnauthorizedException('User not found');

    const permissions = user.role.permissions.map((rp: any) => rp.permission);

    return {
      ...user,
      role: {
        name: user.role.name,
        description: user.role.description,
      },
      permissions,
    };
  }

  async validateGoogleUser(googleProfile: any): Promise<AuthResponseDto> {
    let user: any = await this.prisma.user.findUnique({
      where: { email: googleProfile.email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        oauthAccounts: true,
      },
    });

    if (user) {
      const existingOauth = user.oauthAccounts.find((a: any) => a.provider === 'google');
      if (existingOauth) {
        await this.prisma.oAuthAccount.update({
          where: { id: existingOauth.id },
          data: { accessToken: googleProfile.accessToken },
        });
      } else {
        await this.prisma.oAuthAccount.create({
          data: {
            provider: 'google',
            providerId: googleProfile.googleId,
            accessToken: googleProfile.accessToken,
            userId: user.id,
          },
        });
      }
    } else {
      const clientRole = await this.prisma.role.findFirst({ where: { name: 'CLIENT' } });
      if (!clientRole) throw new Error('CLIENT role not found');

      const randomPassword = await bcrypt.hash(Math.random().toString(36), 12);

      user = await this.prisma.user.create({
        data: {
          email: googleProfile.email,
          firstName: googleProfile.firstName,
          lastName: googleProfile.lastName,
          avatarUrl: googleProfile.avatarUrl,
          emailVerified: true,
          passwordHash: randomPassword,
          roleId: clientRole.id,
          oauthAccounts: {
            create: {
              provider: 'google',
              providerId: googleProfile.googleId,
              accessToken: googleProfile.accessToken,
            },
          },
        },
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      });
    }

    return this.generateTokens(user);
  }

  private async generateTokens(user: any): Promise<AuthResponseDto> {
    const permissions = user.role?.permissions?.map((rp: any) => rp.permission?.name) || [];

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.secret') ?? 'fallback-secret',
        expiresIn: (this.config.get<string>('jwt.expiresIn') ?? '24h') as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('jwt.refreshSecret') ?? 'fallback-refresh-secret',
        expiresIn: (this.config.get<string>('jwt.refreshExpiresIn') ?? '7d') as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        roleId: user.roleId,
        permissions,
      },
    };
  }
}
''')

# ============================================================
# 11. UPDATE AUTH RESPONSE DTO - include permissions
# ============================================================
write_file("modules/auth/dto/auth-response.dto.ts", '''import { ApiProperty } from '@nestjs/swagger';

class UserResponse {
  @ApiProperty() id: string;
  @ApiProperty() email: string;
  @ApiProperty() firstName: string;
  @ApiProperty() lastName: string;
  @ApiProperty() role: string;
  @ApiProperty() roleId: string;
  @ApiProperty({ type: [String] }) permissions: string[];
}

export class AuthResponseDto {
  @ApiProperty() accessToken: string;
  @ApiProperty() refreshToken: string;
  @ApiProperty({ type: UserResponse }) user: UserResponse;
}
''')

# ============================================================
# 12. UPDATE JWT STRATEGY - include permissions
# ============================================================
write_file("modules/auth/strategies/jwt.strategy.ts", '''import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../../../common/interfaces';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret') ?? 'fallback-secret',
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    const permissions = user.role.permissions.map((rp: any) => rp.permission.name);

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.name as any,
      roleId: user.roleId,
      permissions,
    };
  }
}
''')

# ============================================================
# 13. UPDATE AUTH STORE (frontend)
# ============================================================
write_file("../../frontend/src/stores/auth.store.ts", '''import { create } from "zustand";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  roleId: string;
  permissions: string[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasRole: (role: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: typeof window !== "undefined" ? localStorage.getItem("accessToken") : null,
  isAuthenticated: false,
  isLoading: true,
  setAuth: (user, token) => {
    localStorage.setItem("accessToken", token);
    set({ user, token, isAuthenticated: true, isLoading: false });
  },
  logout: () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },
  setLoading: (loading) => set({ isLoading: loading }),
  hasPermission: (permission: string) => {
    const { user } = get();
    return user?.permissions?.includes(permission) ?? false;
  },
  hasAnyPermission: (permissions: string[]) => {
    const { user } = get();
    return permissions.some((p) => user?.permissions?.includes(p)) ?? false;
  },
  hasRole: (role: string) => {
    const { user } = get();
    return user?.role === role;
  },
}));
''')

# ============================================================
# 14. UPDATE SETTINGS SERVICE - add audit logging
# ============================================================
write_file("modules/settings/settings.service.ts", '''import { Injectable, NotFoundException, Logger } from '@nestjs/common';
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
        newValue: dto,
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
          oldValue: old ? { value: old.value } : null,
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
''')

# ============================================================
# 15. UPDATE SETTINGS CONTROLLER - pass userId for audit
# ============================================================
write_file("modules/settings/settings.controller.ts", '''import { Controller, Get, Put, Post, Param, Body, UseGuards, Query } from '@nestjs/common';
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
''')

# ============================================================
# 16. UPDATE API.ts (frontend) - add /api prefix
# ============================================================
write_file("../../frontend/src/lib/api.ts", '''import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Request interceptor: attach JWT
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.href = "/auth/login";
    }
    return Promise.reject(error);
  }
);

export default api;
''')

print("\\n=== Backend Sprint 1.2 generation complete ===")
print(f"Files written in {BASE}")