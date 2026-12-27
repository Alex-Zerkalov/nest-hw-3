import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 404 })
  statusCode: number;

  @ApiProperty({
    description: 'Причина помилки; для помилок валідації — масив повідомлень',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Фільм не знайдено',
  })
  message: string | string[];

  @ApiProperty({ example: '/films/3f0c…', description: 'Шлях запиту' })
  path: string;
}
