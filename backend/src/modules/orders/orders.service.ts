import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto';
import { PaginationDto } from '../../common/dto';
import { OrderStatus, PaymentStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  private async generateOrderNumber(prismaClient: any): Promise<string> {
    const prefix = 'SN';
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    // Use a counter within the transaction
    const count = await prismaClient.order.count({
      where: {
        orderNumber: { startsWith: `${prefix}-${dateStr}` },
      },
    });
    const seq = String(count + 1).padStart(6, '0');
    return `${prefix}-${dateStr}-${seq}`;
  }

  async create(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      let subtotal = 0;
      const orderItems = [];
      let orderCurrency = 'USD';

      for (const item of dto.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.status !== 'ACTIVE') {
          throw new BadRequestException(`Product ${item.productId} is not available`);
        }
        if (product.stockQuantity < item.quantity) {
          throw new BadRequestException(`Insufficient stock for ${product.name}`);
        }

        const unitPrice = item.variantId
          ? (await tx.productVariant.findUniqueOrThrow({ where: { id: item.variantId } })).price
          : product.basePrice;

        const totalPrice = Number(unitPrice) * item.quantity;
        subtotal += totalPrice;

        // Use product's currency or fall back to USD
        if (product.currency) {
          orderCurrency = product.currency;
        }

        orderItems.push({
          quantity: item.quantity,
          unitPrice,
          totalPrice,
          productName: product.name,
          productId: item.productId,
          variantId: item.variantId,
        });

        await tx.product.update({
          where: { id: product.id },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      // Fetch tax and shipping settings
      const taxRate = await this.getTaxRate(userId, dto.addressId);

      const taxAmount = subtotal * (taxRate / 100);
      const shippingAmount = await this.getShippingCost(subtotal);
      const totalAmount = subtotal + taxAmount + shippingAmount;

      const order = await tx.order.create({
        data: {
          orderNumber: await this.generateOrderNumber(tx),
          status: OrderStatus.PENDING,
          subtotal,
          taxAmount,
          shippingAmount,
          totalAmount,
          currency: orderCurrency,
          notes: dto.notes,
          userId,
          addressId: dto.addressId,
          orderItems: { create: orderItems },
        },
        include: { orderItems: true, user: true },
      });

      // Clear cart
      await tx.cartItem.deleteMany({ where: { userId } });

      return order;
    });
  }

  private async getTaxRate(userId: string, addressId?: string): Promise<number> {
    const taxSetting = await this.prisma.setting.findFirst({ where: { key: 'default_tax_rate' } });
    return taxSetting ? parseFloat(taxSetting.value) : 0;
  }

  private async getShippingCost(subtotal: number): Promise<number> {
    const freeAboveSetting = await this.prisma.setting.findFirst({ where: { key: 'free_shipping_above' } });
    const baseShippingSetting = await this.prisma.setting.findFirst({ where: { key: 'base_shipping_cost' } });
    const baseCost = baseShippingSetting ? parseFloat(baseShippingSetting.value) : 0;
    const freeAbove = freeAboveSetting ? parseFloat(freeAboveSetting.value) : Infinity;
    return subtotal >= freeAbove ? 0 : baseCost;
  }

  async findAll(pagination: PaginationDto, userId?: string) {
    const { page, limit, skip, sortBy, sortOrder } = pagination;
    const where = userId ? { userId } : {};
    const [data, total] = await Promise.all([
      this.prisma.order.findMany({
        where, skip, take: limit,
        orderBy: sortBy ? { [sortBy]: sortOrder } : { createdAt: 'desc' },
        include: { orderItems: true, user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
      this.prisma.order.count({ where }),
    ]);
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / (limit ?? 20)) } };
  }

  async findOne(orderNumber: string, userId?: string, userRole?: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: {
        orderItems: true,
        payments: {
          select: {
            id: true,
            amount: true,
            currency: true,
            status: true,
            paymentMethod: true,
            createdAt: true,
            // Exclude sensitive fields like providerTransactionId, rawResponse, etc.
          },
        },
        address: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');

    // IDOR protection: non-admin users can only see their own orders
    if (userRole !== 'ADMIN' && userRole !== 'DEVELOPER' && order.userId !== userId) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return order;
  }

  async updateStatus(orderNumber: string, dto: UpdateOrderStatusDto) {
    await this.findOne(orderNumber);
    return this.prisma.order.update({
      where: { orderNumber },
      data: { status: dto.status },
    });
  }
}