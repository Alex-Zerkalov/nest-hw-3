import { ApiProperty } from '@nestjs/swagger';
import { objectIdProperty } from '../../common/object-id/object-id.js';
import { Hall } from '../schemas/hall.schema.js';

export class HallDto {
  @ApiProperty(objectIdProperty)
  id: string;

  @ApiProperty({ example: 'Синій зал' })
  name: string;

  @ApiProperty({ example: 3 })
  rows: number;

  @ApiProperty({ example: 5 })
  seatsPerRow: number;

  static fromDocument(hall: Hall): HallDto {
    return {
      id: hall._id.toString(),
      name: hall.name,
      rows: hall.rows,
      seatsPerRow: hall.seatsPerRow,
    };
  }
}
