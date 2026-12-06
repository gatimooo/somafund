import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import {
  MAX_UPCOMING_BOOKINGS,
  addDays,
  fromDbDate,
  isValidDate,
  overlaps,
  parseTime,
  toDbDate,
  validateSlot,
  venueNow,
} from './booking-rules';

const RESOURCE_VIEW = { select: { id: true, name: true, kind: true } } as const;

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  listResources() {
    return this.prisma.resource.findMany({ orderBy: [{ kind: 'asc' }, { name: 'asc' }] });
  }

  // The shared weekly calendar. Other people's bookings show as "taken" only:
  // no names, so learners cannot see who booked what.
  async calendar(userId: number, query: CalendarQueryDto) {
    const { from, to } = this.range(query);
    const rows = await this.prisma.booking.findMany({
      where: { status: 'CONFIRMED', date: { gte: toDbDate(from), lte: toDbDate(to) } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    return {
      from,
      to,
      bookings: rows.map((b) => ({
        id: b.id,
        resourceId: b.resourceId,
        date: fromDbDate(b.date),
        startTime: b.startTime,
        endTime: b.endTime,
        mine: b.userId === userId,
      })),
    };
  }

  async findMine(userId: number) {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { resource: RESOURCE_VIEW },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    });
    return rows.map((b) => this.present(b));
  }

  async create(userId: number, dto: CreateBookingDto) {
    const problem = validateSlot(dto);
    if (problem) throw new BadRequestException(problem);

    const start = parseTime(dto.startTime)!;
    const end = parseTime(dto.endTime)!;
    const day = toDbDate(dto.date);

    const booking = await this.prisma.$transaction(async (tx) => {
      // Lock this resource's row. Two people booking the same room at the same
      // moment now take turns, so the clash check below cannot be raced.
      const locked = await tx.$queryRaw<{ id: number }[]>`SELECT id FROM "Resource" WHERE id = ${dto.resourceId} FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException(`Resource ${dto.resourceId} not found`);

      const sameDay = await tx.booking.findMany({
        where: {
          date: day,
          status: 'CONFIRMED',
          OR: [{ resourceId: dto.resourceId }, { userId }],
        },
      });

      const taken = sameDay.some(
        (b) => b.resourceId === dto.resourceId && overlaps(start, end, parseTime(b.startTime)!, parseTime(b.endTime)!),
      );
      if (taken) throw new ConflictException('That time is already booked. Pick another slot.');

      const doubleBooked = sameDay.some(
        (b) => b.userId === userId && overlaps(start, end, parseTime(b.startTime)!, parseTime(b.endTime)!),
      );
      if (doubleBooked) throw new ConflictException('You already have a booking at that time.');

      const upcoming = await tx.booking.count({
        where: { userId, status: 'CONFIRMED', date: { gte: toDbDate(venueNow().date) } },
      });
      if (upcoming >= MAX_UPCOMING_BOOKINGS) {
        throw new ConflictException(`You can hold ${MAX_UPCOMING_BOOKINGS} upcoming bookings. Cancel one to book another.`);
      }

      return tx.booking.create({
        data: { userId, resourceId: dto.resourceId, date: day, startTime: dto.startTime, endTime: dto.endTime },
        include: { resource: RESOURCE_VIEW },
      });
    });
    return this.present(booking);
  }

  // Scoped by owner inside the query: someone else's booking is simply "not found".
  async cancelMine(id: number, userId: number) {
    const changed = await this.prisma.booking.updateMany({
      where: { id, userId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    });
    if (changed.count === 0) {
      const existing = await this.prisma.booking.findFirst({ where: { id, userId }, select: { status: true } });
      if (!existing) throw new NotFoundException(`Booking ${id} not found`);
      throw new ConflictException('That booking was already cancelled.');
    }
    return { id, status: 'CANCELLED' as const };
  }

  // ---- officer side ----

  async listForOfficer(query: CalendarQueryDto) {
    const { from, to } = this.range(query);
    const rows = await this.prisma.booking.findMany({
      where: { date: { gte: toDbDate(from), lte: toDbDate(to) } },
      include: { resource: RESOURCE_VIEW, user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    return {
      from,
      to,
      bookings: rows.map((b) => ({ ...this.present(b), user: b.user })),
    };
  }

  async cancelAny(id: number) {
    const changed = await this.prisma.booking.updateMany({
      where: { id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    });
    if (changed.count === 0) {
      const existing = await this.prisma.booking.findUnique({ where: { id }, select: { status: true } });
      if (!existing) throw new NotFoundException(`Booking ${id} not found`);
      throw new ConflictException('That booking was already cancelled.');
    }
    return { id, status: 'CANCELLED' as const };
  }

  private range(query: CalendarQueryDto) {
    const from = query.from ?? venueNow().date;
    if (!isValidDate(from)) throw new BadRequestException('from must be a real date');
    return { from, to: addDays(from, (query.days ?? 7) - 1) };
  }

  private present<T extends { date: Date }>(b: T) {
    return { ...b, date: fromDbDate(b.date) };
  }
}
