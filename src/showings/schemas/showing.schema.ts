import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Film } from '../../films/schemas/film.schema.js';
import { Hall } from '../../halls/schemas/hall.schema.js';
import { Booking, BookingSchema } from './booking.schema.js';
import { ShowingSeat, ShowingSeatSchema } from './showing-seat.schema.js';

@Schema({ versionKey: false })
export class Showing {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Film.name, required: true })
  film: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Hall.name, required: true })
  hall: Types.ObjectId;

  @Prop({ required: true })
  startsAt: Date;

  @Prop({ required: true })
  price: number;

  @Prop({ type: [ShowingSeatSchema], required: true })
  seats: ShowingSeat[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings: Booking[];
}

export const ShowingSchema = SchemaFactory.createForClass(Showing);

// Розклад: сортування за часом, з фільтром за фільмом і без нього
ShowingSchema.index({ startsAt: 1, _id: 1 });
ShowingSchema.index({ film: 1, startsAt: 1, _id: 1 });
// Перевірка посилань на зал і пошук бронювання для скасування
ShowingSchema.index({ hall: 1 });
ShowingSchema.index({ 'bookings._id': 1 });
