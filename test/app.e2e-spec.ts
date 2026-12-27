import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

describe('Cinema API (e2e)', () => {
  let app: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  const unknownId = () => new Types.ObjectId().toString();

  const film = { title: 'Дюна', durationMinutes: 155, releaseYear: 2021 };
  const startsAt = '2030-06-15T18:00:00.000Z';

  const createFilm = async () =>
    (await api().post('/films').send(film).expect(201)).body;
  const createHall = async (rows = 3, seatsPerRow = 5) =>
    (
      await api()
        .post('/halls')
        .send({ name: `Зал ${randomUUID()}`, rows, seatsPerRow })
        .expect(201)
    ).body;
  const createShowing = async (overrides = {}) => {
    const [f, h] = [await createFilm(), await createHall()];
    const { body } = await api()
      .post('/showings')
      .send({
        filmId: f.id,
        hallId: h.id,
        startsAt,
        price: 12500,
        ...overrides,
      })
      .expect(201);
    return body;
  };
  const book = (id: string, ...seats: [number, number][]) =>
    api()
      .post(`/showings/${id}/bookings`)
      .send({ seats: seats.map(([row, seat]) => ({ row, seat })) });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  describe('films', () => {
    it('CRUD', async () => {
      const created = await createFilm();
      expect(created).toEqual({ id: expect.any(String), ...film });

      const list = await api().get('/films').expect(200);
      expect(list.body).toContainEqual(created);

      const patched = await api()
        .patch(`/films/${created.id}`)
        .send({ title: 'Дюна 2' })
        .expect(200);
      expect(patched.body).toEqual({ ...created, title: 'Дюна 2' });
      await api().get(`/films/${created.id}`).expect(200, patched.body);

      const removed = await api().delete(`/films/${created.id}`).expect(204);
      expect(removed.text).toBe('');
      await api().get(`/films/${created.id}`).expect(404);
    });

    it.each([
      [{}],
      [{ ...film, title: 5 }],
      [{ ...film, title: '' }],
      [{ ...film, durationMinutes: 0 }],
      [{ ...film, durationMinutes: '155' }],
      [{ ...film, releaseYear: 20.5 }],
    ])('POST %j → 400', async (body) => {
      await api().post('/films').send(body).expect(400);
    });

    it('PATCH: неправильний тип або null → 400', async () => {
      const { id } = await createFilm();
      await api().patch(`/films/${id}`).send({ title: 1 }).expect(400);
      await api().patch(`/films/${id}`).send({ title: null }).expect(400);
    });

    it('зайві поля відкидаються', async () => {
      const { body } = await api()
        .post('/films')
        .send({ ...film, id: 'x', extra: 1 })
        .expect(201);
      expect(body.id).not.toBe('x');
      expect(body).not.toHaveProperty('extra');
    });

    it('невідомий id → 404, фільм із сеансом → 409', async () => {
      const id = unknownId();
      await api().get(`/films/${id}`).expect(404);
      await api().patch(`/films/${id}`).send({}).expect(404);
      await api().delete(`/films/${id}`).expect(404);

      const showing = await createShowing();
      await api().delete(`/films/${showing.filmId}`).expect(409);
    });
  });

  describe('halls', () => {
    it('створення, перелік місць, видалення', async () => {
      const hall = await createHall();
      const { body } = await api().get(`/halls/${hall.id}`).expect(200);
      expect(body.seats).toHaveLength(15);
      expect(body.seats[0]).toEqual({ row: 1, seat: 1 });
      expect(body.seats[5]).toEqual({ row: 2, seat: 1 });
      expect(body.seats[14]).toEqual({ row: 3, seat: 5 });

      const list = await api().get('/halls').expect(200);
      expect(list.body).toContainEqual(hall);

      await api().delete(`/halls/${hall.id}`).expect(204);
      await api().get(`/halls/${hall.id}`).expect(404);
      await api().delete(`/halls/${hall.id}`).expect(404);
    });

    it('помилки: 400, дубль назви 409, зал із сеансом 409', async () => {
      const hall = await createHall();
      const { id: _id, ...copy } = hall;
      await api().post('/halls').send(copy).expect(409);
      await api().post('/halls').send({ name: 'x' }).expect(400);
      await api()
        .post('/halls')
        .send({ ...copy, rows: 1.5 })
        .expect(400);
      await api()
        .post('/halls')
        .send({ ...copy, rows: -1 })
        .expect(400);

      const showing = await createShowing();
      await api().delete(`/halls/${showing.hallId}`).expect(409);
    });
  });

  describe('showings', () => {
    it('помилки створення → 400 з причиною', async () => {
      const [f, h] = [await createFilm(), await createHall()];
      const body = { filmId: f.id, hallId: h.id, startsAt, price: 100 };
      const post = (patch: object) =>
        api()
          .post('/showings')
          .send({ ...body, ...patch })
          .expect(400);

      expect((await post({ filmId: unknownId() })).body.message).toMatch(
        'Фільм',
      );
      expect((await post({ hallId: unknownId() })).body.message).toMatch('Зал');
      expect(
        (await post({ startsAt: '2020-01-01T10:00:00Z' })).body.message,
      ).toMatch('startsAt');
      expect((await post({ startsAt: 'завтра' })).body.message[0]).toMatch(
        'startsAt',
      );
      expect((await post({ price: 10.5 })).body.message[0]).toMatch('price');
      await post({ price: 0 });
      await post({ filmId: 'abc' });
    });

    it('GET /showings/:id повертає назви', async () => {
      const showing = await createShowing();
      const { body } = await api().get(`/showings/${showing.id}`).expect(200);
      expect(body).toEqual({
        id: showing.id,
        filmTitle: 'Дюна',
        hallName: expect.stringContaining('Зал'),
        startsAt,
        price: 12500,
      });
      await api().get(`/showings/${unknownId()}`).expect(404);
    });

    it('фільтрація за фільмом і датою, стабільне сортування', async () => {
      const [f, h] = [await createFilm(), await createHall()];
      const add = async (time: string) =>
        (
          await api()
            .post('/showings')
            .send({ filmId: f.id, hallId: h.id, startsAt: time, price: 100 })
            .expect(201)
        ).body.id as string;

      const late = await add('2031-03-02T00:00:00.000Z');
      const same = [
        await add('2031-03-01T10:00:00.000Z'),
        await add('2031-03-01T10:00:00.000Z'),
      ].sort();
      const edge = await add('2031-03-01T23:59:59.999Z');
      await createShowing({ startsAt: '2031-03-01T12:00:00.000Z' });

      const ids = async (query: object) => {
        const { body } = await api().get('/showings').query(query).expect(200);
        return (body.items ?? body).map((item: { id: string }) => item.id);
      };

      expect(await ids({ filmId: f.id })).toEqual([...same, edge, late]);
      expect(await ids({ filmId: f.id, date: '2031-03-01' })).toEqual([
        ...same,
        edge,
      ]);
      expect(await ids({ date: '2031-03-01' })).toHaveLength(4);
      expect(await ids({ date: '2031-01-01' })).toEqual([]);
    });

    it('пагінація: сторінки не перетинаються, desc обертає порядок', async () => {
      const [f, h] = [await createFilm(), await createHall()];
      for (const hour of [10, 10, 10, 12, 14]) {
        await api()
          .post('/showings')
          .send({
            filmId: f.id,
            hallId: h.id,
            startsAt: `2032-01-01T${hour}:00:00.000Z`,
            price: 100,
          })
          .expect(201);
      }
      const page = async (query: object) =>
        (
          await api()
            .get('/showings')
            .query({ filmId: f.id, ...query })
            .expect(200)
        ).body;

      const pages = [
        await page({ limit: 2 }),
        await page({ limit: 2, page: 2 }),
        await page({ limit: 2, page: 3 }),
      ];
      expect(pages.map((p) => p.items.length)).toEqual([2, 2, 1]);
      expect(pages[1]).toMatchObject({ total: 5, page: 2, limit: 2 });
      const items = pages.flatMap((p) => p.items);
      expect(new Set(items.map((i) => i.id)).size).toBe(5);

      const all = await page({});
      expect(all).toMatchObject({ page: 1, limit: 20, total: 5 });
      expect(all.items).toEqual(items);
      const desc = await page({ sort: 'desc' });
      expect(desc.items[0].startsAt).toBe('2032-01-01T14:00:00.000Z');
      expect(await page({ page: 9 })).toMatchObject({ items: [], total: 5 });
    });

    it.each([
      { page: 0 },
      { page: 'x' },
      { page: 1.5 },
      { limit: 0 },
      { limit: 101 },
      { limit: '' },
      { sort: 'up' },
      { filmId: 'abc' },
      { filmId: 'дванадцять12' },
    ])('GET /showings %j → 400', async (query) => {
      await api().get('/showings').query(query).expect(400);
    });

    it.each(['01.03.2031', '2031-3-1', '2031-02-31'])(
      'date=%s → 400',
      async (date) => {
        await api().get('/showings').query({ date }).expect(400);
      },
    );
  });

  describe('bookings', () => {
    it('бронювання, конфлікт без часткового запису, скасування', async () => {
      const { id } = await createShowing();
      const { body } = await book(id, [1, 1], [1, 2]).expect(201);
      expect(body).toMatchObject({
        id: expect.any(String),
        showingId: id,
        totalPrice: 25000,
        seats: [
          { row: 1, seat: 1 },
          { row: 1, seat: 2 },
        ],
      });

      await book(id, [3, 5], [1, 2]).expect(409);

      const booked = async () => {
        const res = await api().get(`/showings/${id}/seats`).expect(200);
        expect(res.body).toHaveLength(15);
        return res.body.filter((s: { isBooked: boolean }) => s.isBooked);
      };
      expect(await booked()).toHaveLength(2);

      const own = await api().get(`/showings/${id}/bookings`).expect(200);
      expect(own.body).toHaveLength(1);
      const all = await api().get('/bookings').expect(200);
      expect(all.body.map((b: { id: string }) => b.id)).toContain(body.id);

      await api().delete(`/bookings/${body.id}`).expect(204);
      await api().delete(`/bookings/${body.id}`).expect(404);
      expect(await booked()).toHaveLength(0);
      await book(id, [1, 2]).expect(201);
    });

    it('паралельні запити на одне місце: успішний лише один', async () => {
      const { id } = await createShowing();
      const results = await Promise.all(
        Array.from({ length: 8 }, (_, i) => book(id, [2, 2], [3, (i % 5) + 1])),
      );
      const codes = results.map((res) => res.status).sort();
      expect(codes).toEqual([201, ...Array(7).fill(409)]);
      const list = await api().get(`/showings/${id}/bookings`).expect(200);
      expect(list.body).toHaveLength(1);
    });

    it('паралельне бронювання всього залу: успішне лише одне', async () => {
      const { id } = await createShowing();
      const seats = Array.from({ length: 15 }, (_, i): [number, number] => [
        Math.floor(i / 5) + 1,
        (i % 5) + 1,
      ]);
      const results = await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          book(id, ...(i % 2 ? seats : seats.toReversed())),
        ),
      );
      const codes = results.map((res) => res.status).sort();
      expect(codes).toEqual([201, ...Array(9).fill(409)]);
      // Відповідь не розкриває деталей бази
      const conflict = results.find((res) => res.status === 409);
      expect(conflict?.body).toEqual({
        statusCode: 409,
        message: 'Одне або кілька місць уже заброньовані',
        path: `/showings/${id}/bookings`,
      });
    });

    it('помилки 400 і 404', async () => {
      const { id } = await createShowing();
      await book(id).expect(400);
      await book(id, [1, 1], [1, 1]).expect(400);
      await book(id, [4, 1]).expect(400);
      await book(id, [1, 6]).expect(400);
      await book(id, [0, 1]).expect(400);
      await book(id, [1.5, 1]).expect(400);
      await api()
        .post(`/showings/${id}/bookings`)
        .send({ seats: [{ row: 1 }] })
        .expect(400);
      await api()
        .post(`/showings/${id}/bookings`)
        .send({ seats: [null] })
        .expect(400);
      await api().post(`/showings/${id}/bookings`).send({}).expect(400);

      const unknown = unknownId();
      await book(unknown, [1, 1]).expect(404);
      await api().get(`/showings/${unknown}/seats`).expect(404);
      await api().get(`/showings/${unknown}/bookings`).expect(404);
      await api().delete(`/bookings/${unknown}`).expect(404);
    });
  });

  it.each(['abc', 'twelve_chars', `0x${'a'.repeat(22)}`, randomUUID()])(
    'id %s не є ObjectId → 400 на всіх маршрутах',
    async (id) => {
      const seats = [{ row: 1, seat: 1 }];
      const responses = await Promise.all([
        api().get(`/films/${id}`),
        api().patch(`/films/${id}`).send({}),
        api().delete(`/films/${id}`),
        api().get(`/halls/${id}`),
        api().delete(`/halls/${id}`),
        api().get(`/showings/${id}`),
        api().get(`/showings/${id}/seats`),
        api().get(`/showings/${id}/bookings`),
        api().post(`/showings/${id}/bookings`).send({ seats }),
        api().delete(`/bookings/${id}`),
      ]);
      for (const { status, body } of responses) {
        expect(status).toBe(400);
        expect(body.message).toMatch('24 шістнадцяткові символи');
      }
    },
  );

  it('місця й бронювання не потрапляють у відповіді про сеанс', async () => {
    const showing = await createShowing();
    expect(Object.keys(showing).sort()).toEqual([
      'filmId',
      'hallId',
      'id',
      'price',
      'startsAt',
    ]);
    const { body } = await api()
      .get('/showings')
      .query({ filmId: showing.filmId })
      .expect(200);
    expect(Object.keys(body.items[0]).sort()).toEqual([
      'filmTitle',
      'hallName',
      'id',
      'price',
      'startsAt',
    ]);
  });

  it('усі помилки мають структуру { statusCode, message, path }', async () => {
    const notFound = await api().get('/nowhere?x=1').expect(404);
    expect(notFound.body).toEqual({
      statusCode: 404,
      message: expect.any(String),
      path: '/nowhere?x=1',
    });
    const invalid = await api().post('/films').send({}).expect(400);
    expect(invalid.body).toEqual({
      statusCode: 400,
      message: expect.any(Array),
      path: '/films',
    });
  });

  it('Swagger доступний на /docs', async () => {
    await api().get('/docs').expect(200);
    const { body } = await api().get('/docs-json').expect(200);
    expect(Object.keys(body.paths).sort()).toEqual([
      '/bookings',
      '/bookings/{id}',
      '/films',
      '/films/{id}',
      '/halls',
      '/halls/{id}',
      '/showings',
      '/showings/{id}',
      '/showings/{id}/bookings',
      '/showings/{id}/seats',
    ]);
  });
});
