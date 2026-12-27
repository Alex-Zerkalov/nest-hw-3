import { ApiProperty } from '@nestjs/swagger';
import { SeatDto } from './create-booking.dto.js';

export class SeatStateDto extends SeatDto {
  @ApiProperty({ example: false, description: 'Чи зайняте місце' })
  isBooked: boolean;
}
