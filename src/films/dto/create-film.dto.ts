import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class CreateFilmDto {
  @ApiProperty({ example: 'Дюна' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 155,
    minimum: 1,
    description: 'Тривалість у хвилинах',
  })
  @IsInt()
  @Min(1)
  @Max(1000)
  durationMinutes: number;

  @ApiProperty({ example: 2021, minimum: 1888 })
  @IsInt()
  @Min(1888)
  @Max(2100)
  releaseYear: number;
}
