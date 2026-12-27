import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, Max, Min } from 'class-validator';
import {
  IsObjectId,
  objectIdProperty,
} from '../../common/object-id/object-id.js';

export class CreateShowingDto {
  @ApiProperty(objectIdProperty)
  @IsObjectId()
  filmId: string;

  @ApiProperty(objectIdProperty)
  @IsObjectId()
  hallId: string;

  @ApiProperty({
    format: 'date-time',
    example: '2030-06-15T18:00:00.000Z',
    description: 'Час початку в майбутньому, ISO 8601',
  })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt: string;

  @ApiProperty({
    example: 12500,
    minimum: 1,
    maximum: 200_000,
    description: 'Ціна квитка в копійках',
  })
  @IsInt()
  @Min(1)
  @Max(200_000)
  price: number;
}
