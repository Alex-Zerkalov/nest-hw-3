import { PartialType } from '@nestjs/swagger';
import { CreateFilmDto } from './create-film.dto.js';

// skipNullProperties: false — відсутнє поле дозволене, а null дає 400
export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
