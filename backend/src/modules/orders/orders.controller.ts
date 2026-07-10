import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto';
import { PaginationDto } from '../../common/dto';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { CurrentUser, Roles, RequirePermissions } from '../../common/decorators';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @Roles('ADMIN', 'DEVELOPER')
  @ApiOperation({ summary: 'List all orders (admin)' })
  findAll(@Query() pagination: PaginationDto) {
    return this.ordersService.findAll(pagination);
  }

  @Get('my')
  @ApiOperation({ summary: 'List current user orders' })
  findMyOrders(@CurrentUser('id') userId: string, @Query() pagination: PaginationDto) {
    return this.ordersService.findAll(pagination, userId);
  }

  @Get(':orderNumber')
  @ApiOperation({ summary: 'Get order by order number' })
  findOne(@Param('orderNumber') orderNumber: string, @CurrentUser('id') userId: string, @CurrentUser('role') userRole: string) {
    return this.ordersService.findOne(orderNumber, userId, userRole);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new order' })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(userId, dto);
  }

  @Patch(':orderNumber/status')
  @Roles('ADMIN', 'DEVELOPER')
  @RequirePermissions('orders.update_status')
  @ApiOperation({ summary: 'Update order status' })
  updateStatus(@Param('orderNumber') orderNumber: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(orderNumber, dto);
  }
}
