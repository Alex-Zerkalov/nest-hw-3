import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

/** Місце сеансу. bookingId дорівнює null, доки місце вільне. */
@Schema({ _id: false })
export class ShowingSeat {
  @Prop({ required: true })
  row: number;

  @Prop({ required: true })
  seat: number;

  @Prop({ type: Types.ObjectId, default: null })
  bookingId: Types.ObjectId | null;
}

export const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);
