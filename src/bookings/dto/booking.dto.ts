import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { objectIdProperty } from '../../common/object-id/object-id.js';
import { Booking } from '../../showings/schemas/booking.schema.js';
import { SeatDto } from './create-booking.dto.js';

export class BookingDto {
  @ApiProperty(objectIdProperty)
  id: string;

  @ApiProperty(objectIdProperty)
  showingId: string;

  @ApiProperty({ type: [SeatDto] })
  seats: SeatDto[];

  @ApiProperty({ example: 25000, description: 'Підсумкова ціна в копійках' })
  totalPrice: number;

  @ApiProperty({ format: 'date-time' })
  createdAt: Date;

  static fromDocument(
    showingId: Types.ObjectId | string,
    booking: Booking,
  ): BookingDto {
    return {
      id: booking._id.toString(),
      showingId: showingId.toString(),
      seats: booking.seats.map(({ row, seat }) => ({ row, seat })),
      totalPrice: booking.totalPrice,
      createdAt: booking.createdAt,
    };
  }
}
