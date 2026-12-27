import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Showing, ShowingSchema } from '../showings/schemas/showing.schema.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { ShowingBookingsController } from './showing-bookings.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Showing.name, schema: ShowingSchema }]),
  ],
  controllers: [BookingsController, ShowingBookingsController],
  providers: [BookingsService],
})
export class BookingsModule {}
