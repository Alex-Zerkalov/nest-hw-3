import { ApiProperty } from '@nestjs/swagger';
import { objectIdProperty } from '../../common/object-id/object-id.js';

/** Сеанс з назвами фільму й залу замість ідентифікаторів. */
export class ShowingViewDto {
  @ApiProperty(objectIdProperty)
  id: string;

  @ApiProperty({ example: 'Дюна' })
  filmTitle: string;

  @ApiProperty({ example: 'Синій зал' })
  hallName: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T18:00:00.000Z' })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ціна квитка в копійках' })
  price: number;
}
