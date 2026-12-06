import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

// A small in-memory stand-in for Prisma, so these tests exercise the real
// controllers, guards, pipes and services without a database.
function createFakePrisma() {
  const db = {
    users: [
      { id: 1, email: 'officer@x.test', name: 'Olivia Officer', role: 'OFFICER' },
      { id: 2, email: 'amani@x.test', name: 'Amani', role: 'APPLICANT' },
      { id: 3, email: 'baraka@x.test', name: 'Baraka', role: 'APPLICANT' },
    ] as any[],
    funds: [
      { id: 1, title: 'Stipend', description: 'd', type: 'STIPEND', budgetTotal: 6000, budgetRemaining: 6000, maxAward: 5000, deadline: new Date(Date.now() + 864e5), isOpen: true },
      { id: 2, title: 'Closed fund', description: 'd', type: 'EXAM_FEE', budgetTotal: 100, budgetRemaining: 100, maxAward: 100, deadline: new Date(Date.now() - 864e5), isOpen: true },
      { id: 3, title: 'Laptop loan', description: 'd', type: 'DEVICE_LOAN', budgetTotal: 0, budgetRemaining: 0, maxAward: 0, deadline: new Date(Date.now() + 864e5), isOpen: true },
    ] as any[],
    applications: [] as any[],
    events: [] as any[],
  };
  let appSeq = 1;
  let evSeq = 1;
  const match = (row: any, where: any = {}) =>
    Object.entries(where).every(([k, v]: [string, any]) =>
      v && typeof v === 'object' && 'in' in v ? v.in.includes(row[k]) : row[k] === v,
    );
  const view = (a: any) => ({
    ...a,
    fund: db.funds.find((f) => f.id === a.fundId),
    user: db.users.find((u) => u.id === a.userId),
    // mirrors the service's `select`: the acting officer's id is never returned
    events: db.events
      .filter((e) => e.applicationId === a.id)
      .map(({ id, status, note, createdAt }) => ({ id, status, note, createdAt })),
  });

  const prisma: any = {
    db,
    user: { findUnique: async ({ where }: any) => db.users.find((u) => u.id === where.id) ?? null },
    fund: {
      findUnique: async ({ where }: any) => db.funds.find((f) => f.id === where.id) ?? null,
      updateMany: async ({ where, data }: any) => {
        const f = db.funds.find((x) => x.id === where.id && x.budgetRemaining >= where.budgetRemaining.gte);
        if (!f) return { count: 0 };
        f.budgetRemaining -= data.budgetRemaining.decrement;
        return { count: 1 };
      },
    },
    application: {
      create: async ({ data }: any) => {
        if (db.applications.some((a) => a.userId === data.userId && a.fundId === data.fundId)) {
          throw Object.assign(new Error('unique'), { code: 'P2002' });
        }
        const a = { id: appSeq++, status: 'SUBMITTED', amountAwarded: null, officerNote: null, createdAt: new Date(), ...data };
        delete a.events;
        db.applications.push(a);
        db.events.push({ id: evSeq++, applicationId: a.id, createdAt: new Date(), note: null, ...data.events.create });
        return view(a);
      },
      findFirst: async ({ where }: any) => {
        const a = db.applications.find((x) => match(x, where));
        return a ? view(a) : null;
      },
      findUnique: async ({ where }: any) => {
        const a = db.applications.find((x) => x.id === where.id);
        return a ? view(a) : null;
      },
      findUniqueOrThrow: async ({ where }: any) => view(db.applications.find((x) => x.id === where.id)),
      findMany: async ({ where }: any) => db.applications.filter((x) => match(x, where)).map(view),
      count: async ({ where }: any) => db.applications.filter((x) => match(x, where)).length,
      updateMany: async ({ where, data }: any) => {
        const rows = db.applications.filter((x) => match(x, where));
        rows.forEach((r) => Object.assign(r, data));
        return { count: rows.length };
      },
    },
    applicationEvent: {
      create: async ({ data }: any) => {
        db.events.push({ id: evSeq++, createdAt: new Date(), note: null, ...data });
      },
    },
    $queryRaw: async () => [1],
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    $transaction: async (arg: any) => (typeof arg === 'function' ? arg(prisma) : Promise.all(arg)),
  };
  return prisma;
}

describe('Applications (e2e)', () => {
  let app: INestApplication;
  let prisma: ReturnType<typeof createFakePrisma>;
  let tokens: Record<string, string>;
  const http = () => request(app.getHttpServer());
  const as = (who: string) => ({ Authorization: `Bearer ${tokens[who]}` });
  const longReason = 'I need this support to finish my diploma this term.';

  beforeEach(async () => {
    prisma = createFakePrisma();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    const jwt = app.get(JwtService, { strict: false });
    tokens = {
      officer: jwt.sign({ sub: 1 }),
      amani: jwt.sign({ sub: 2 }),
      baraka: jwt.sign({ sub: 3 }),
    };
  });

  afterEach(async () => {
    await app?.close();
  });

  it('requires a token to apply', async () => {
    await http().post('/applications').send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(401);
  });

  it('creates an application with the first timeline entry', async () => {
    const res = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 3000, reason: longReason }).expect(201);
    expect(res.body.status).toBe('SUBMITTED');
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].status).toBe('SUBMITTED');
    expect(res.body.events[0]).not.toHaveProperty('actorId');
  });

  it('rejects a userId or status smuggled into the body', async () => {
    await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 3000, reason: longReason, userId: 3, status: 'APPROVED' }).expect(400);
  });

  it('rejects amounts above the fund maximum and too-short reasons', async () => {
    await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 5001, reason: longReason }).expect(400);
    await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 100, reason: 'short' }).expect(400);
  });

  it('refuses a closed fund and a duplicate application', async () => {
    await http().post('/applications').set(as('amani')).send({ fundId: 2, amountRequested: 50, reason: longReason }).expect(409);
    await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(201);
    await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(409);
  });

  it('does not let officers apply', async () => {
    await http().post('/applications').set(as('officer')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(403);
  });

  it("hides one applicant's application from another (404, not 403)", async () => {
    const created = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(201);
    await http().get(`/applications/${created.body.id}`).set(as('baraka')).expect(404);
    await http().patch(`/applications/${created.body.id}/cancel`).set(as('baraka')).expect(404);
    const mine = await http().get('/applications/mine').set(as('baraka')).expect(200);
    expect(mine.body).toHaveLength(0);
  });

  it('keeps officer routes away from applicants', async () => {
    await http().get('/admin/applications').set(as('amani')).expect(403);
    await http().patch('/admin/applications/1/status').set(as('amani')).send({ status: 'APPROVED' }).expect(403);
    await http().get('/admin/applications').expect(401);
  });

  it('walks the full review path and spends the budget once', async () => {
    const created = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 4000, reason: longReason }).expect(201);
    const id = created.body.id;

    // cannot skip the review step
    await http().patch(`/admin/applications/${id}/status`).set(as('officer')).send({ status: 'APPROVED' }).expect(409);
    await http().patch(`/admin/applications/${id}/status`).set(as('officer')).send({ status: 'UNDER_REVIEW' }).expect(200);
    const approved = await http().patch(`/admin/applications/${id}/status`).set(as('officer')).send({ status: 'APPROVED', amountAwarded: 3500, note: 'Approved' }).expect(200);
    expect(approved.body.amountAwarded).toBe(3500);
    expect(prisma.db.funds[0].budgetRemaining).toBe(2500);

    await http().patch(`/admin/applications/${id}/status`).set(as('officer')).send({ status: 'DISBURSED' }).expect(200);
    const tracked = await http().get(`/applications/${id}`).set(as('amani')).expect(200);
    expect(tracked.body.events.map((e: any) => e.status)).toEqual(['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'DISBURSED']);
  });

  it('refuses an approval that would overspend the fund budget', async () => {
    const a = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 4000, reason: longReason }).expect(201);
    const b = await http().post('/applications').set(as('baraka')).send({ fundId: 1, amountRequested: 4000, reason: longReason }).expect(201);
    for (const id of [a.body.id, b.body.id]) {
      await http().patch(`/admin/applications/${id}/status`).set(as('officer')).send({ status: 'UNDER_REVIEW' }).expect(200);
    }
    await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'APPROVED' }).expect(200);
    // 6000 total, 4000 spent: a second 4000 must not fit
    await http().patch(`/admin/applications/${b.body.id}/status`).set(as('officer')).send({ status: 'APPROVED' }).expect(409);
    expect(prisma.db.funds[0].budgetRemaining).toBe(2000);
  });

  it('requires a reason to reject and rejects awards above the maximum', async () => {
    const a = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(201);
    await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'REJECTED' }).expect(400);
    await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'UNDER_REVIEW' }).expect(200);
    await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'APPROVED', amountAwarded: 9999 }).expect(400);
  });

  it('lets an applicant cancel only while it is still open', async () => {
    const a = await http().post('/applications').set(as('amani')).send({ fundId: 1, amountRequested: 1000, reason: longReason }).expect(201);
    const cancelled = await http().patch(`/applications/${a.body.id}/cancel`).set(as('amani')).expect(200);
    expect(cancelled.body.status).toBe('CANCELLED');
    await http().patch(`/applications/${a.body.id}/cancel`).set(as('amani')).expect(409);
  });

  it('accepts a loan application without an amount and awards no money', async () => {
    const a = await http().post('/applications').set(as('amani')).send({ fundId: 3, reason: longReason }).expect(201);
    expect(a.body.amountRequested).toBe(0);
    await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'UNDER_REVIEW' }).expect(200);
    const ok = await http().patch(`/admin/applications/${a.body.id}/status`).set(as('officer')).send({ status: 'APPROVED' }).expect(200);
    expect(ok.body.amountAwarded).toBe(0);
  });
});
