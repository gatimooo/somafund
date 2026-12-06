import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { prismaErrorCode } from '../common/prisma-errors';

@Injectable()
export class SavedService {
  constructor(private prisma: PrismaService) {}

  // Always scoped to the signed-in user: there is no way to ask for someone else's list.
  async list(userId: number) {
    const rows = await this.prisma.savedFund.findMany({
      where: { userId },
      include: { fund: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => r.fund);
  }

  // Idempotent: saving twice is fine, so a double tap never shows an error.
  async save(userId: number, fundId: number) {
    try {
      await this.prisma.savedFund.create({ data: { userId, fundId } });
    } catch (e) {
      const code = prismaErrorCode(e);
      if (code === 'P2002') return { saved: true }; // already saved
      if (code === 'P2003') throw new NotFoundException(`Fund ${fundId} not found`);
      throw e;
    }
    return { saved: true };
  }

  async remove(userId: number, fundId: number) {
    await this.prisma.savedFund.deleteMany({ where: { userId, fundId } });
    return { saved: false };
  }
}
