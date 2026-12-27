import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ versionKey: false })
export class Film {
  _id: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  durationMinutes: number;

  @Prop({ required: true })
  releaseYear: number;
}

export const FilmSchema = SchemaFactory.createForClass(Film);
