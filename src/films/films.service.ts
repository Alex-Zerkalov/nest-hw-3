import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { FilmDto } from './dto/film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './schemas/film.schema.js';

@Injectable()
export class FilmsService {
  constructor(
    @InjectModel(Film.name) private readonly filmModel: Model<Film>,
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
  ) {}

  async create(dto: CreateFilmDto): Promise<FilmDto> {
    return FilmDto.fromDocument(await this.filmModel.create(dto));
  }

  async findAll(): Promise<FilmDto[]> {
    const films = await this.filmModel.find().sort({ title: 1, _id: 1 }).lean();
    return films.map((film) => FilmDto.fromDocument(film));
  }

  async exists(id: string): Promise<boolean> {
    return (await this.filmModel.exists({ _id: id })) !== null;
  }

  async findOne(id: string): Promise<FilmDto> {
    const film = await this.filmModel.findById(id).lean();
    if (!film) {
      throw this.notFound(id);
    }
    return FilmDto.fromDocument(film);
  }

  async update(id: string, dto: UpdateFilmDto): Promise<FilmDto> {
    const film = await this.filmModel
      .findByIdAndUpdate(id, { $set: dto }, { returnDocument: 'after' })
      .lean();
    if (!film) {
      throw this.notFound(id);
    }
    return FilmDto.fromDocument(film);
  }

  async remove(id: string): Promise<void> {
    if (await this.showingModel.exists({ film: new Types.ObjectId(id) })) {
      throw new ConflictException(
        'Фільм не можна видалити: на нього посилаються сеанси',
      );
    }
    const { deletedCount } = await this.filmModel.deleteOne({ _id: id });
    if (deletedCount === 0) {
      throw this.notFound(id);
    }
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Фільм з id ${id} не знайдено`);
  }
}
