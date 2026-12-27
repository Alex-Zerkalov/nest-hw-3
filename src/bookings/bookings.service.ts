import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Booking } from '../showings/schemas/booking.schema.js';
import { ShowingSeat } from '../showings/schemas/showing-seat.schema.js';
import { Showing } from '../showings/schemas/showing.schema.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto, SeatDto } from './dto/create-booking.dto.js';
import { SeatStateDto } from './dto/seat-state.dto.js';

const seatKey = ({ row, seat }: SeatDto) => `${row}:${seat}`;

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showingModel: Model<Showing>,
  ) {}

  /** Збирає бронювання з документів усіх сеансів. */
  async findAll(): Promise<BookingDto[]> {
    const rows = await this.showingModel.aggregate<
      Pick<Showing, '_id'> & { bookings: Booking }
    >([
      { $unwind: '$bookings' },
      { $project: { bookings: 1 } },
      { $sort: { 'bookings.createdAt': 1, 'bookings._id': 1 } },
    ]);
    return rows.map((row) => BookingDto.fromDocument(row._id, row.bookings));
  }

  async findByShowing(showingId: string): Promise<BookingDto[]> {
    const showing = await this.showingModel
      .findById(showingId)
      .select('bookings')
      .lean();
    if (!showing) {
      throw this.showingNotFound(showingId);
    }
    return showing.bookings.map((booking) =>
      BookingDto.fromDocument(showing._id, booking),
    );
  }

  async findSeats(showingId: string): Promise<SeatStateDto[]> {
    const { seats } = await this.findShowingSeats(showingId);
    return seats.map(({ row, seat, bookingId }) => ({
      row,
      seat,
      isBooked: bookingId !== null,
    }));
  }

  async create(showingId: string, dto: CreateBookingDto): Promise<BookingDto> {
    const { seats, price } = await this.findShowingSeats(showingId);
    this.assertSeatsExist(dto.seats, seats);

    const booking: Booking = {
      _id: new Types.ObjectId(),
      seats: dto.seats.map(({ row, seat }) => ({ row, seat })),
      totalPrice: price * dto.seats.length,
      createdAt: new Date(),
    };

    // Умова «усі місця вільні» і запис виконуються однією атомарною операцією
    // над документом сеансу, тому двічі місце не продається
    const { matchedCount } = await this.showingModel.updateOne(
      {
        _id: new Types.ObjectId(showingId),
        $and: booking.seats.map(({ row, seat }) => ({
          seats: { $elemMatch: { row, seat, bookingId: null } },
        })),
      },
      {
        $set: { 'seats.$[target].bookingId': booking._id },
        $push: { bookings: booking },
      },
      {
        arrayFilters: [
          {
            $or: booking.seats.map(({ row, seat }) => ({
              'target.row': row,
              'target.seat': seat,
            })),
          },
        ],
      },
    );
    if (matchedCount === 0) {
      throw new ConflictException('Одне або кілька місць уже заброньовані');
    }

    return BookingDto.fromDocument(showingId, booking);
  }

  async remove(id: string): Promise<void> {
    const bookingId = new Types.ObjectId(id);
    const { matchedCount } = await this.showingModel.updateOne(
      { 'bookings._id': bookingId },
      {
        $set: { 'seats.$[target].bookingId': null },
        $pull: { bookings: { _id: bookingId } },
      },
      { arrayFilters: [{ 'target.bookingId': bookingId }] },
    );
    if (matchedCount === 0) {
      throw new NotFoundException(`Бронювання з id ${id} не знайдено`);
    }
  }

  private async findShowingSeats(
    id: string,
  ): Promise<Pick<Showing, 'seats' | 'price'>> {
    const showing = await this.showingModel
      .findById(id)
      .select('seats price')
      .lean();
    if (!showing) {
      throw this.showingNotFound(id);
    }
    return showing;
  }

  private assertSeatsExist(requested: SeatDto[], seats: ShowingSeat[]): void {
    const existing = new Set(seats.map(seatKey));
    const unknown = requested.find((seat) => !existing.has(seatKey(seat)));
    if (unknown) {
      throw new BadRequestException(
        `У залі немає місця: ряд ${unknown.row}, місце ${unknown.seat}`,
      );
    }
  }

  private showingNotFound(id: string): NotFoundException {
    return new NotFoundException(`Сеанс з id ${id} не знайдено`);
  }
}
