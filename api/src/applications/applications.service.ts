import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { prismaErrorCode } from '../common/prisma-errors';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ListApplicationsQueryDto } from './dto/list-applications-query.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import {
  APPLICANT_CANCELLABLE,
  canOfficerMove,
  isMoneyFund,
  resolveAward,
} from './application-rules';

// What an applicant sees: their own application and its public timeline.
// The officer who acted is deliberately not exposed to the applicant.
const APPLICANT_VIEW = {
  fund: { select: { id: true, title: true, type: true } },
  events: {
    select: { id: true, status: true, note: true, createdAt: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ApplicationInclude;

const OFFICER_LIST_VIEW = {
  user: { select: { id: true, name: true, email: true } },
  fund: { select: { id: true, title: true, type: true } },
} satisfies Prisma.ApplicationInclude;

const OFFICER_DETAIL_VIEW = {
  ...OFFICER_LIST_VIEW,
  events: {
    select: { id: true, status: true, note: true, createdAt: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ApplicationInclude;

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateApplicationDto) {
    const fund = await this.prisma.fund.findUnique({ where: { id: dto.fundId } });
    if (!fund) throw new NotFoundException(`Fund ${dto.fundId} not found`);
    if (!fund.isOpen || fund.deadline.getTime() <= Date.now()) {
      throw new ConflictException('This fund is no longer accepting applications');
    }

    let amountRequested = 0;
    if (isMoneyFund(fund.type)) {
      const asked = dto.amountRequested ?? 0;
      if (asked < 1 || asked > fund.maxAward) {
        throw new BadRequestException(`Amount must be between 1 and ${fund.maxAward} KES`);
      }
      amountRequested = asked;
    }

    try {
      return await this.prisma.application.create({
        data: {
          userId, // always from the verified token, never from the request body
          fundId: fund.id,
          amountRequested,
          reason: dto.reason.trim(),
          // the first entry of the visible status timeline, written in the same insert
          events: { create: { status: 'SUBMITTED', actorId: userId } },
        },
        include: APPLICANT_VIEW,
      });
    } catch (e) {
      // insert and catch rather than check first, so two simultaneous requests cannot both pass
      if (prismaErrorCode(e) === 'P2002') {
        throw new ConflictException('You have already applied to this fund');
      }
      if (prismaErrorCode(e) === 'P2003') {
        throw new UnauthorizedException('Your session is no longer valid. Please log in again.');
      }
      throw e;
    }
  }

  findMine(userId: number) {
    return this.prisma.application.findMany({
      where: { userId },
      include: APPLICANT_VIEW,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Scoped by owner inside the query: someone else's application is simply "not found".
  async findOneMine(id: number, userId: number) {
    const application = await this.prisma.application.findFirst({
      where: { id, userId },
      include: APPLICANT_VIEW,
    });
    if (!application) throw new NotFoundException(`Application ${id} not found`);
    return application;
  }

  async cancel(id: number, userId: number) {
    return this.prisma.$transaction(async (tx) => {
      const changed = await tx.application.updateMany({
        where: { id, userId, status: { in: APPLICANT_CANCELLABLE } },
        data: { status: 'CANCELLED' },
      });

      if (changed.count === 0) {
        const existing = await tx.application.findFirst({
          where: { id, userId },
          select: { status: true },
        });
        if (!existing) throw new NotFoundException(`Application ${id} not found`);
        throw new ConflictException(`A ${existing.status} application can no longer be cancelled`);
      }

      await tx.applicationEvent.create({
        data: { applicationId: id, status: 'CANCELLED', actorId: userId, note: 'Cancelled by the applicant' },
      });
      return tx.application.findUniqueOrThrow({ where: { id }, include: APPLICANT_VIEW });
    });
  }

  // ---- officer side ----

  async findAllForOfficer(query: ListApplicationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.ApplicationWhereInput = query.status ? { status: query.status } : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.application.findMany({
        where,
        include: OFFICER_LIST_VIEW,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.application.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOneForOfficer(id: number) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: OFFICER_DETAIL_VIEW,
    });
    if (!application) throw new NotFoundException(`Application ${id} not found`);
    return application;
  }

  async changeStatus(id: number, dto: UpdateApplicationStatusDto, officerId: number) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { fund: true },
    });
    if (!application) throw new NotFoundException(`Application ${id} not found`);

    if (!canOfficerMove(application.status, dto.status)) {
      throw new ConflictException(
        `An application cannot move from ${application.status} to ${dto.status}`,
      );
    }

    const note = dto.note?.trim() || undefined;
    if (dto.status === 'REJECTED' && !note) {
      throw new BadRequestException('Please give the applicant a reason for rejecting');
    }

    let amountAwarded: number | undefined;
    if (dto.status === 'APPROVED') {
      const award = resolveAward(application.fund, application.amountRequested, dto.amountAwarded);
      if ('error' in award) throw new BadRequestException(award.error);
      amountAwarded = award.amount;
    }

    return this.prisma.$transaction(async (tx) => {
      // Only change the row if it is still in the status we read. A concurrent
      // change by another officer makes this match nothing instead of overwriting it.
      const moved = await tx.application.updateMany({
        where: { id, status: application.status },
        data: {
          status: dto.status,
          ...(amountAwarded !== undefined && { amountAwarded }),
          ...(note !== undefined && { officerNote: note }),
        },
      });
      if (moved.count === 0) {
        throw new ConflictException('This application was just changed by someone else. Reload and try again.');
      }

      // The budget cap: reserve the award in one conditional statement, so two
      // approvals can never together spend more than the fund holds.
      if (amountAwarded !== undefined && amountAwarded > 0) {
        const reserved = await tx.fund.updateMany({
          where: { id: application.fundId, budgetRemaining: { gte: amountAwarded } },
          data: { budgetRemaining: { decrement: amountAwarded } },
        });
        if (reserved.count === 0) {
          throw new ConflictException('This fund does not have enough budget left for that award');
        }
      }

      await tx.applicationEvent.create({
        data: { applicationId: id, status: dto.status, note, actorId: officerId },
      });
      return tx.application.findUniqueOrThrow({ where: { id }, include: OFFICER_DETAIL_VIEW });
    });
  }
}
