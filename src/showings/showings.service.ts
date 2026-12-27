import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type QueryFilter, Types } from 'mongoose';
import { FilmsService } from '../films/films.service.js';
import { Film } from '../films/schemas/film.schema.js';
import { HallsService } from '../halls/halls.service.js';
import { Hall } from '../halls/schemas/hall.schema.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsDto, SortOrder } from './dto/find-showings.dto.js';
import { ShowingPageDto } from './dto/showing-page.dto.js';
import { ShowingViewDto } from './dto/showing-view.dto.js';
import { ShowingDto } from './dto/showing.dto.js';
import { Showing } from './schemas/showing.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;

type ShowingSummary = Pick<Showing, '_id' | 'startsAt' | 'price'> & {
  film: Pick<Film, 'title'>;
  hall: Pick<Hall, 'name'>;
};

@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(dto: CreateShowingDto): Promise<ShowingDto> {
    // Тут 400, а не 404: помилка в тілі запиту, а не в адресі
    if (!(await this.filmsService.exists(dto.filmId))) {
      throw new BadRequestException(`Фільм з id ${dto.filmId} не знайдено`);
    }
    const hall = await this.hallsService.findById(dto.hallId);
    if (!hall) {
      throw new BadRequestException(`Зал з id ${dto.hallId} не знайдено`);
    }

    const startsAt = new Date(dto.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      throw new BadRequestException('startsAt має бути датою ISO 8601');
    }
    if (startsAt <= new Date()) {
      throw new BadRequestException('startsAt має бути в майбутньому');
    }

    const showing = await this.showingModel.create({
      film: new Types.ObjectId(dto.filmId),
      hall: hall._id,
      startsAt,
      price: dto.price,
      seats: this.hallsService
        .buildSeats(hall)
        .map((seat) => ({ ...seat, bookingId: null })),
    });
    return ShowingDto.fromDocument(showing);
  }

  async findAll(query: FindShowingsDto): Promise<ShowingPageDto> {
    const { filmId, date, page, limit, sort } = query;

    const filter: QueryFilter<Showing> = {};
    if (filmId) {
      filter.film = new Types.ObjectId(filmId);
    }
    if (date) {
      const from = new Date(`${date}T00:00:00.000Z`);
      filter.startsAt = { $gte: from, $lt: new Date(from.getTime() + DAY_MS) };
    }

    const [showings, total] = await Promise.all([
      this.findSummaries(filter)
        .sort({ startsAt: sort === SortOrder.Desc ? -1 : 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.showingModel.countDocuments(filter),
    ]);
    return {
      items: showings.map((showing) => this.toView(showing)),
      total,
      page,
      limit,
    };
  }

  async findOneView(id: string): Promise<ShowingViewDto> {
    const [showing] = await this.findSummaries({ _id: new Types.ObjectId(id) });
    if (!showing) {
      throw new NotFoundException(`Сеанс з id ${id} не знайдено`);
    }
    return this.toView(showing);
  }

  /** Сеанси з назвами фільму й залу, без місць і бронювань. */
  private findSummaries(filter: QueryFilter<Showing>) {
    return this.showingModel
      .find(filter)
      .select('film hall startsAt price')
      .populate<{ film: Pick<Film, 'title'> }>('film', 'title')
      .populate<{ hall: Pick<Hall, 'name'> }>('hall', 'name')
      .lean();
  }

  private toView(showing: ShowingSummary): ShowingViewDto {
    return {
      id: showing._id.toString(),
      filmTitle: showing.film.title,
      hallName: showing.hall.name,
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
