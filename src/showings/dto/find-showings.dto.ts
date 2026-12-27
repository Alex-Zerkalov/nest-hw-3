import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  IsObjectId,
  objectIdProperty,
} from '../../common/object-id/object-id.js';
import { IsCalendarDate } from '../../common/validators/is-calendar-date.js';

export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc',
}

export class FindShowingsDto {
  @ApiPropertyOptional({
    ...objectIdProperty,
    description: 'Лише сеанси фільму, ObjectId',
  })
  @IsOptional()
  @IsObjectId()
  filmId?: string;

  @ApiPropertyOptional({
    example: '2030-06-15',
    description: 'Лише сеанси, що починаються цієї доби (UTC), YYYY-MM-DD',
  })
  @IsOptional()
  @IsCalendarDate()
  date?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page: number = 1;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 20,
    description: 'Кількість записів на сторінці',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({
    enum: SortOrder,
    default: SortOrder.Asc,
    description: 'Порядок за часом початку',
  })
  @IsEnum(SortOrder)
  sort: SortOrder = SortOrder.Asc;
}
