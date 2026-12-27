import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ApiPropertyOptions } from '@nestjs/swagger';
import { Matches } from 'class-validator';

// Types.ObjectId.isValid приймає і довільний рядок з 12 символів,
// тому формат перевіряється регулярним виразом
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;
const FORMAT_MESSAGE = 'має бути ObjectId: 24 шістнадцяткові символи';

/** Опис ідентифікатора для Swagger. */
export const objectIdProperty: ApiPropertyOptions = {
  example: '665f1c2ab4d3e8f0a1b2c3d4',
  pattern: '^[0-9a-f]{24}$',
  description: 'ObjectId: 24 шістнадцяткові символи',
};

/** Перевіряє формат ObjectId у полі DTO. */
export const IsObjectId = () =>
  Matches(OBJECT_ID_PATTERN, { message: `$property ${FORMAT_MESSAGE}` });

/** Перевіряє формат ObjectId у параметрі шляху до звернення до бази. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!OBJECT_ID_PATTERN.test(value)) {
      throw new BadRequestException(`id ${FORMAT_MESSAGE}`);
    }
    return value;
  }
}
