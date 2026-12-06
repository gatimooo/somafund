import { Module } from '@nestjs/common';
import { AdminBookingsController, BookingsController, ResourcesController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  controllers: [ResourcesController, BookingsController, AdminBookingsController],
  providers: [BookingsService],
})
export class BookingsModule {}
