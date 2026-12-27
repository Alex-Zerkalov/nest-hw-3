import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ _id: false })
export class BookedSeat {
  @Prop({ required: true })
  row: number;

  @Prop({ required: true })
  seat: number;
}

export const BookedSeatSchema = SchemaFactory.createForClass(BookedSeat);

/** Бронювання, вкладене в документ сеансу. */
@Schema()
export class Booking {
  _id: Types.ObjectId;

  @Prop({ type: [BookedSeatSchema], required: true })
  seats: BookedSeat[];

  @Prop({ required: true })
  totalPrice: number;

  @Prop({ required: true })
  createdAt: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
