import { ApiProperty } from '@nestjs/swagger';
import { HallDto } from './hall.dto.js';

export class HallSeatDto {
  @ApiProperty({ example: 1 })
  row: number;

  @ApiProperty({ example: 4 })
  seat: number;
}

export class HallDetailsDto extends HallDto {
  @ApiProperty({ type: [HallSeatDto], description: 'Усі місця залу' })
  seats: HallSeatDto[];
}
