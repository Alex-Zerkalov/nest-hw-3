import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  Min,
  ValidateNested,
} from 'class-validator';

export class SeatDto {
  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  row: number;

  @ApiProperty({ example: 4, minimum: 1 })
  @IsInt()
  @Min(1)
  seat: number;
}

export class CreateBookingDto {
  @ApiProperty({ type: [SeatDto], description: 'Місця без повторів' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((seat?: SeatDto) => `${seat?.row}:${seat?.seat}`, {
    message: 'Одне й те саме місце вказано двічі',
  })
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats: SeatDto[];
}
