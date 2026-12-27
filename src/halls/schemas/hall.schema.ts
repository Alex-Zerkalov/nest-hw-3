import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ versionKey: false })
export class Hall {
  _id: Types.ObjectId;

  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ required: true })
  rows: number;

  @Prop({ required: true })
  seatsPerRow: number;
}

export const HallSchema = SchemaFactory.createForClass(Hall);
