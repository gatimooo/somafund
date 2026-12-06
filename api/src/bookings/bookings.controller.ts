import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';

// Anyone can see what can be booked.
@Controller('resources')
export class ResourcesController {
  constructor(private bookings: BookingsService) {}

  @Get()
  list() {
    return this.bookings.listResources();
  }
}

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private bookings: BookingsService) {}

  @Get('calendar')
  calendar(@CurrentUser() user: AuthUser, @Query() query: CalendarQueryDto) {
    return this.bookings.calendar(user.userId, query);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.bookings.findMine(user.userId);
  }

  // Officers run the spaces rather than use them, so only learners book.
  @Post()
  @Roles('APPLICANT')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.userId, dto);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.bookings.cancelMine(id, user.userId);
  }
}

@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OFFICER')
export class AdminBookingsController {
  constructor(private bookings: BookingsService) {}

  @Get()
  list(@Query() query: CalendarQueryDto) {
    return this.bookings.listForOfficer(query);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.bookings.cancelAny(id);
  }
}
