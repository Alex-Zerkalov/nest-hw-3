import { ApiProperty } from '@nestjs/swagger';
import { ShowingViewDto } from './showing-view.dto.js';

export class ShowingPageDto {
  @ApiProperty({ type: [ShowingViewDto], description: 'Поточна сторінка' })
  items: ShowingViewDto[];

  @ApiProperty({ example: 42, description: 'Усього сеансів за фільтрами' })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;
}
