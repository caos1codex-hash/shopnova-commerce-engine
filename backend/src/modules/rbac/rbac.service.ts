import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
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
