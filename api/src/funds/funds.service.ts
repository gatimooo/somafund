import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ListFundsQueryDto } from './dto/list-funds-query.dto';

@Injectable()
export class FundsService {
  constructor(private prisma: PrismaService) {}

  findAll(query: ListFundsQueryDto) {
    const where: Prisma.FundWhereInput = {};
    if (query.type) where.type = query.type;
    if (query.openOnly) {
      where.isOpen = true;
      where.deadline = { gt: new Date() };
    }
    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.fund.findMany({ where, orderBy: { deadline: 'asc' } });
  }

  async findOne(id: number) {
    const fund = await this.prisma.fund.findUnique({ where: { id } });
    if (!fund) throw new NotFoundException(`Fund ${id} not found`);
    return fund;
  }

  // Public transparency: totals only, never anything about individual people.
  async transparency() {
    const [funds, byStatus] = await Promise.all([
      this.prisma.fund.aggregate({ _sum: { budgetTotal: true, budgetRemaining: true }, _count: true }),
      this.prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    const total = funds._sum.budgetTotal ?? 0;
    const remaining = funds._sum.budgetRemaining ?? 0;
    const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]));
    return {
      funds: funds._count,
      budgetTotal: total,
      budgetCommitted: total - remaining,
      budgetRemaining: remaining,
      applicationsByStatus: counts,
    };
  }
}
