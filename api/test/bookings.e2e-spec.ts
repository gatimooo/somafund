import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { addDays, isSunday, venueNow } from '../src/bookings/booking-rules';

const RESOURCES = [
  { id: 1, name: 'Computer Lab A', kind: 'LAB', description: null },
  { id: 2, name: 'Loan Laptop 01', kind: 'DEVICE', description: null },
];
const USERS: Record<number, { name: string; email: string; role: string }> = {
  10: { name: 'Ann', email: 'ann@x.test', role: 'APPLICANT' },
  11: { name: 'Ben', email: 'ben@x.test', role: 'APPLICANT' },
  99: { name: 'Grace', email: 'grace@x.test', role: 'OFFICER' },
};

// Upcoming working days, whatever "today" is when the tests run.
function workingDays() {
  const out: string[] = [];
  let d = addDays(venueNow().date, 2);
  while (out.length < 4) {
    if (!isSunday(d)) out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

function createFakePrisma() {
  let nextId = 1;
  const bookings: any[] = [];
  const same = (a: Date, b: Date) => a.getTime() === b.getTime();

  const matches = (b: any, where: any = {}): boolean => {
    if (where.id !== undefined && b.id !== where.id) return false;
    if (where.userId !== undefined && b.userId !== where.userId) return false;
    if (where.resourceId !== undefined && b.resourceId !== where.resourceId) return false;
    if (where.status !== undefined && b.status !== where.status) return false;
    if (where.date instanceof Date && !same(b.date, where.date)) return false;
    if (where.date && !(where.date instanceof Date)) {
      if (where.date.gte && b.date < where.date.gte) return false;
      if (where.date.lte && b.date > where.date.lte) return false;
    }
    if (where.OR && !where.OR.some((c: any) => matches(b, c))) return false;
    return true;
  };
  const withRelations = (b: any, include: any) => ({
    ...b,
    ...(include?.resource ? { resource: RESOURCES.find((r) => r.id === b.resourceId) } : {}),
    ...(include?.user ? { user: { id: b.userId, name: USERS[b.userId].name, email: USERS[b.userId].email } } : {}),
  });

  const db: any = {
    user: {
      findUnique: async ({ where }: any) => (USERS[where.id] ? { id: where.id, ...USERS[where.id] } : null),
    },
    resource: { findMany: async () => RESOURCES },
    booking: {
      findMany: async ({ where, include }: any = {}) =>
        bookings
          .filter((b) => matches(b, where))
          .sort((x, y) => x.date.getTime() - y.date.getTime() || x.startTime.localeCompare(y.startTime))
          .map((b) => withRelations(b, include)),
      count: async ({ where }: any) => bookings.filter((b) => matches(b, where)).length,
      create: async ({ data, include }: any) => {
        const row = { id: nextId++, status: 'CONFIRMED', createdAt: new Date(), ...data };
        bookings.push(row);
        return withRelations(row, include);
      },
      updateMany: async ({ where, data }: any) => {
        const hit = bookings.filter((b) => matches(b, where));
        hit.forEach((b) => Object.assign(b, data));
        return { count: hit.length };
      },
      findFirst: async ({ where }: any) => bookings.find((b) => matches(b, where)) ?? null,
      findUnique: async ({ where }: any) => bookings.find((b) => b.id === where.id) ?? null,
    },
    // Tagged template: the first interpolated value is the resource id being locked.
    $queryRaw: async (_strings: TemplateStringsArray, id: number) => (RESOURCES.some((r) => r.id === id) ? [{ id }] : []),
    $transaction: async (fn: any) => fn(db),
    $connect: async () => undefined,
    $disconnect: async () => undefined,
  };
  return db;
}

describe('Bookings (e2e)', () => {
  let app: INestApplication;
  let ann: string;
  let ben: string;
  let officer: string;
  const [d1, d2, d3, d4] = workingDays();

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(createFakePrisma())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    const jwt = app.get(JwtService, { strict: false });
    ann = jwt.sign({ sub: 10 });
    ben = jwt.sign({ sub: 11 });
    officer = jwt.sign({ sub: 99 });
  });
  afterEach(async () => app?.close());

  const http = () => request(app.getHttpServer());
  const book = (token: string, body: object) => http().post('/bookings').set('Authorization', `Bearer ${token}`).send(body);
  const slot = (over: object = {}) => ({ resourceId: 1, date: d1, startTime: '09:00', endTime: '10:00', ...over });

  it('lists resources publicly but guards everything else', async () => {
    const res = await http().get('/resources').expect(200);
    expect(res.body).toHaveLength(2);
    await http().get('/bookings/calendar').expect(401);
    await http().get('/bookings/mine').expect(401);
    await http().post('/bookings').send(slot()).expect(401);
    await http().get('/admin/bookings').expect(401);
  });

  it('books a slot and returns it with the resource', async () => {
    const res = await book(ann, slot()).expect(201);
    expect(res.body).toMatchObject({ date: d1, startTime: '09:00', endTime: '10:00', status: 'CONFIRMED' });
    expect(res.body.resource).toMatchObject({ id: 1, name: 'Computer Lab A' });
    const mine = await http().get('/bookings/mine').set('Authorization', `Bearer ${ann}`).expect(200);
    expect(mine.body).toHaveLength(1);
  });

  it('rejects an overlapping booking on the same resource', async () => {
    await book(ann, slot()).expect(201);
    const res = await book(ben, slot({ startTime: '09:30', endTime: '10:30' })).expect(409);
    expect(res.body.message).toContain('already booked');
  });

  it('allows back-to-back slots and other resources at the same time', async () => {
    await book(ann, slot()).expect(201);
    await book(ben, slot({ startTime: '10:00', endTime: '11:00' })).expect(201);
    await book(ben, slot({ resourceId: 2 })).expect(201);
  });

  it('stops a learner being in two places at once', async () => {
    await book(ann, slot()).expect(201);
    const res = await book(ann, slot({ resourceId: 2, startTime: '09:30', endTime: '10:30' })).expect(409);
    expect(res.body.message).toContain('already have a booking');
  });

  it('caps upcoming bookings at three', async () => {
    await book(ann, slot({ date: d1 })).expect(201);
    await book(ann, slot({ date: d2 })).expect(201);
    await book(ann, slot({ date: d3 })).expect(201);
    const res = await book(ann, slot({ date: d4 })).expect(409);
    expect(res.body.message).toContain('3 upcoming');
  });

  it('validates the request', async () => {
    await book(ann, slot({ startTime: '07:00', endTime: '08:00' })).expect(400);
    await book(ann, slot({ startTime: '10:00', endTime: '09:00' })).expect(400);
    await book(ann, slot({ date: '2020-01-01' })).expect(400);
    await book(ann, slot({ date: 'tomorrow' })).expect(400);
    await book(ann, { ...slot(), extra: 1 }).expect(400);
    await book(ann, slot({ resourceId: 999 })).expect(404);
  });

  it('does not let officers book', async () => {
    await book(officer, slot()).expect(403);
  });

  it('lets only the owner cancel, and cancelling frees the slot', async () => {
    const made = await book(ann, slot()).expect(201);
    const id = made.body.id;
    await http().patch(`/bookings/${id}/cancel`).set('Authorization', `Bearer ${ben}`).expect(404);
    await http().patch(`/bookings/${id}/cancel`).set('Authorization', `Bearer ${ann}`).expect(200);
    await http().patch(`/bookings/${id}/cancel`).set('Authorization', `Bearer ${ann}`).expect(409);
    await book(ben, slot()).expect(201);
  });

  it('shows the calendar without revealing who booked', async () => {
    await book(ann, slot()).expect(201);
    const res = await http()
      .get(`/bookings/calendar?from=${d1}&days=3`)
      .set('Authorization', `Bearer ${ben}`)
      .expect(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0]).toMatchObject({ resourceId: 1, date: d1, mine: false });
    expect(JSON.stringify(res.body)).not.toMatch(/Ann|ann@x\.test|userId/);
    const own = await http().get(`/bookings/calendar?from=${d1}`).set('Authorization', `Bearer ${ann}`).expect(200);
    expect(own.body.bookings[0].mine).toBe(true);
    await http().get('/bookings/calendar?days=99').set('Authorization', `Bearer ${ann}`).expect(400);
  });

  it('gives officers names and the power to cancel any booking', async () => {
    const made = await book(ann, slot()).expect(201);
    await http().get('/admin/bookings').set('Authorization', `Bearer ${ann}`).expect(403);
    const list = await http().get(`/admin/bookings?from=${d1}`).set('Authorization', `Bearer ${officer}`).expect(200);
    expect(list.body.bookings[0].user).toMatchObject({ name: 'Ann', email: 'ann@x.test' });
    await http().patch(`/admin/bookings/${made.body.id}/cancel`).set('Authorization', `Bearer ${officer}`).expect(200);
    await http().patch(`/admin/bookings/9999/cancel`).set('Authorization', `Bearer ${officer}`).expect(404);
    await book(ben, slot()).expect(201);
  });
});
