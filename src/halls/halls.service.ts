import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, mongo, Types } from 'mongoose';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallDetailsDto, HallSeatDto } from './dto/hall-details.dto.js';
import { HallDto } from './dto/hall.dto.js';
import { Hall } from './schemas/hall.schema.js';

const DUPLICATE_KEY = 11000;

@Injectable()
export class HallsService implements OnModuleInit {
  constructor(
    @InjectModel(Hall.name) private readonly hallModel: Model<Hall>,
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
  ) {}

  /** Унікальний індекс має існувати до першого запиту. */
  async onModuleInit(): Promise<void> {
    await this.hallModel.init();
  }

  async create(dto: CreateHallDto): Promise<HallDto> {
    try {
      return HallDto.fromDocument(await this.hallModel.create(dto));
    } catch (error) {
      if (
        error instanceof mongo.MongoServerError &&
        error.code === DUPLICATE_KEY
      ) {
        throw new ConflictException(`Зал з назвою «${dto.name}» вже існує`);
      }
      throw error;
    }
  }

  async findAll(): Promise<HallDto[]> {
    const halls = await this.hallModel.find().sort({ name: 1 }).lean();
    return halls.map((hall) => HallDto.fromDocument(hall));
  }

  /** Повертає null, а не помилку: потрібну відповідь обирає той, хто викликав. */
  async findById(id: string | Types.ObjectId): Promise<Hall | null> {
    return this.hallModel.findById(id).lean();
  }

  async findOneWithSeats(id: string): Promise<HallDetailsDto> {
    const hall = await this.findById(id);
    if (!hall) {
      throw this.notFound(id);
    }
    return { ...HallDto.fromDocument(hall), seats: this.buildSeats(hall) };
  }

  /** Розгортає rows × seatsPerRow у перелік місць. */
  buildSeats(hall: Pick<Hall, 'rows' | 'seatsPerRow'>): HallSeatDto[] {
    return Array.from({ length: hall.rows * hall.seatsPerRow }, (_, index) => ({
      row: Math.floor(index / hall.seatsPerRow) + 1,
      seat: (index % hall.seatsPerRow) + 1,
    }));
  }

  async remove(id: string): Promise<void> {
    if (await this.showingModel.exists({ hall: new Types.ObjectId(id) })) {
      throw new ConflictException(
        'Зал не можна видалити: на нього посилаються сеанси',
      );
    }
    const { deletedCount } = await this.hallModel.deleteOne({ _id: id });
    if (deletedCount === 0) {
      throw this.notFound(id);
    }
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Зал з id ${id} не знайдено`);
  }
}
