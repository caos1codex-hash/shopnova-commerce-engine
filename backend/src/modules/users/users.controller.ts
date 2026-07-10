import { Controller, Get, Patch, Delete, Param, Query, Post, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto, BlockUserDto } from './dto';
import { PaginationDto } from '../../common/dto';
import { JwtAuthGuard, PermissionsGuard } from '../../common/guards';
import { CurrentUser, RequirePermissions } from '../../common/decorators';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.view_all')
  @ApiOperation({ summary: 'List all users (admin/developer)' })
  findAll(@Query() pagination: PaginationDto) {
    return this.usersService.findAll(pagination);
  }

  @Get('stats')
  @RequirePermissions('analytics.view')
  @ApiOperation({ summary: 'Get user statistics' })
  getStats() {
    return this.usersService.getStats();
  }

  @Get(':id')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user by ID' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user profile' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser('id') currentUserId: string, @Req() req: any) {
    return this.usersService.update(id, dto, currentUserId, req);
  }

  @Post(':id/block')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Block a user (admin only)' })
  blockUser(@Param('id') id: string, @Body() dto: BlockUserDto, @CurrentUser('id') adminId: string, @Req() req: any) {
    return this.usersService.blockUser(id, dto, adminId, req);
  }

  @Post(':id/activate')
  @RequirePermissions('users.manage')
  @ApiOperation({ summary: 'Activate a user (admin only)' })
  activateUser(@Param('id') id: string, @CurrentUser('id') adminId: string, @Req() req: any) {
    return this.usersService.activateUser(id, adminId, req);
  }

  @Delete(':id')
  @RequirePermissions('users.delete')
  @ApiOperation({ summary: 'Soft delete user (developer only)' })
  remove(@Param('id') id: string, @CurrentUser('id') currentUserId: string, @Req() req: any) {
    return this.usersService.remove(id, currentUserId, req);
  }

  @Get(':id/audit')
  @RequirePermissions('audit.view')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user audit history' })
  getAuditHistory(@Param('id') id: string) {
    return this.usersService.getAuditHistory(id);
  }

  @Get(':id/orders')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user orders' })
  getOrders(@Param('id') id: string, @Query() pagination: PaginationDto) {
    return this.usersService.getOrders(id, pagination);
  }

  @Get(':id/addresses')
  @RequirePermissions('users.view')
  @ApiOperation({ summary: 'Get user addresses' })
  getAddresses(@Param('id') id: string) {
    return this.usersService.getAddresses(id);
  }
}
