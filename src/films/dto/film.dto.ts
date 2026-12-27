import { ApiProperty } from '@nestjs/swagger';
import { objectIdProperty } from '../../common/object-id/object-id.js';
import { Film } from '../schemas/film.schema.js';

export class FilmDto {
  @ApiProperty(objectIdProperty)
  id: string;

  @ApiProperty({ example: 'Дюна' })
  title: string;

  @ApiProperty({ example: 155, description: 'Тривалість у хвилинах' })
  durationMinutes: number;

  @ApiProperty({ example: 2021 })
  releaseYear: number;

  static fromDocument(film: Film): FilmDto {
    return {
      id: film._id.toString(),
      title: film.title,
      durationMinutes: film.durationMinutes,
      releaseYear: film.releaseYear,
    };
  }
}
