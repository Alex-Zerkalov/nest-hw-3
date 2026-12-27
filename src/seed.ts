import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from './app.module.js';
import { BookingsService } from './bookings/bookings.service.js';
import { Film } from './films/schemas/film.schema.js';
import { HallsService } from './halls/halls.service.js';
import { Hall } from './halls/schemas/hall.schema.js';
import { Showing } from './showings/schemas/showing.schema.js';

const FILMS = [
  { title: 'Дюна', durationMinutes: 155, releaseYear: 2021 },
  { title: 'Тіні забутих предків', durationMinutes: 97, releaseYear: 1965 },
];

const HALLS = [
  { name: 'Синій зал', rows: 5, seatsPerRow: 8 },
  { name: 'Червоний зал', rows: 3, seatsPerRow: 5 },
];

// Індекси фільму й залу з масивів вище
const SHOWINGS = [
  { film: 0, hall: 0, startsAt: '2030-06-15T15:00:00.000Z', price: 18000 },
  { film: 1, hall: 1, startsAt: '2030-06-16T17:30:00.000Z', price: 12500 },
  { film: 0, hall: 1, startsAt: '2030-06-17T18:00:00.000Z', price: 15000 },
  { film: 1, hall: 0, startsAt: '2030-06-18T16:00:00.000Z', price: 12500 },
];

const BOOKED_SEATS = [
  { row: 1, seat: 1 },
  { row: 1, seat: 2 },
];

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});

/** Наявні документи не змінюються, тож seed можна запускати повторно. */
async function seed(): Promise<void> {
  const filmModel = app.get<Model<Film>>(getModelToken(Film.name), {
    strict: false,
  });
  const hallModel = app.get<Model<Hall>>(getModelToken(Hall.name), {
    strict: false,
  });
  const showingModel = app.get<Model<Showing>>(getModelToken(Showing.name), {
    strict: false,
  });
  const hallsService = app.get(HallsService, { strict: false });
  const upsert = { upsert: true, returnDocument: 'after' } as const;

  const films: Film[] = [];
  for (const { title, releaseYear, durationMinutes } of FILMS) {
    films.push(
      await filmModel
        .findOneAndUpdate(
          { title, releaseYear },
          { $setOnInsert: { durationMinutes } },
          upsert,
        )
        .lean(),
    );
  }

  const halls: Hall[] = [];
  for (const { name, rows, seatsPerRow } of HALLS) {
    halls.push(
      await hallModel
        .findOneAndUpdate(
          { name },
          { $setOnInsert: { rows, seatsPerRow } },
          upsert,
        )
        .lean(),
    );
  }

  const showings: Showing[] = [];
  for (const { film, hall, startsAt, price } of SHOWINGS) {
    const seats = hallsService
      .buildSeats(halls[hall])
      .map((seat) => ({ ...seat, bookingId: null }));
    showings.push(
      await showingModel
        .findOneAndUpdate(
          {
            film: films[film]._id,
            hall: halls[hall]._id,
            startsAt: new Date(startsAt),
          },
          { $setOnInsert: { price, seats, bookings: [] } },
          upsert,
        )
        .lean(),
    );
  }

  const [first] = showings;
  if (first.bookings.length === 0) {
    await app
      .get(BookingsService, { strict: false })
      .create(first._id.toString(), { seats: BOOKED_SEATS });
  }
}

try {
  await seed();
  console.log('Базу заповнено початковими даними');
} finally {
  await app.close();
}
