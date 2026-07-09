import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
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
