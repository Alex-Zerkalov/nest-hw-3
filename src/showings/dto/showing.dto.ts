import { ApiProperty } from '@nestjs/swagger';
import { objectIdProperty } from '../../common/object-id/object-id.js';
import { Showing } from '../schemas/showing.schema.js';

/** Створений сеанс без місць і бронювань. */
export class ShowingDto {
  @ApiProperty(objectIdProperty)
  id: string;

  @ApiProperty(objectIdProperty)
  filmId: string;

  @ApiProperty(objectIdProperty)
  hallId: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T18:00:00.000Z' })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ціна квитка в копійках' })
  price: number;

  static fromDocument(showing: Showing): ShowingDto {
    return {
      id: showing._id.toString(),
      filmId: showing.film.toString(),
      hallId: showing.hall.toString(),
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
