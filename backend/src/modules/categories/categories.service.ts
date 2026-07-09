import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  private generateSlug(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  async create(dto: CreateCategoryDto) {
    const slug = this.generateSlug(dto.name);
    const existing = await this.prisma.category.findUnique({ where: { slug } });
    if (existing) throw new ConflictException('Category with similar name already exists');
    return this.prisma.category.create({
      data: { ...dto, slug },
      include: { parent: true },
    });
  }

  async findAll() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      include: { children: { where: { isActive: true }, include: { children: true } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { parent: true, children: true, products: { take: 10 } },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async update(id: string, dto: UpdateCategoryDto) {
    await this.findOne(id);
    if (dto.name) (dto as any).slug = this.generateSlug(dto.name);
    return this.prisma.category.update({ where: { id }, data: dto as any });
  }

  async remove(id: string) {
    const children = await this.prisma.category.count({ where: { parentId: id } });
    if (children > 0) throw new ConflictException('Cannot delete category with subcategories');
    await this.findOne(id);
    return this.prisma.category.delete({ where: { id } });
  }
}
