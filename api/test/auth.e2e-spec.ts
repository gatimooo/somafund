import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

type Row = { id: number; email: string; name: string; password: string; role: string };

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const users = new Map<number, Row>();
  let nextId = 1;

  // An in-memory stand-in for the users table, so no real database is needed.
  const prisma = {
    onModuleInit: jest.fn(),
    onModuleDestroy: jest.fn(),
    $queryRaw: jest.fn(),
    user: {
      create: async ({ data }: { data: Omit<Row, 'id' | 'role'> }) => {
        if ([...users.values()].some((u) => u.email === data.email)) {
          throw Object.assign(new Error('unique'), { code: 'P2002' });
        }
        const row = { id: nextId++, role: 'APPLICANT', ...data };
        users.set(row.id, row);
        return row;
      },
      findUnique: async ({ where }: { where: { id?: number; email?: string } }) =>
        where.id !== undefined
          ? (users.get(where.id) ?? null)
          : ([...users.values()].find((u) => u.email === where.email) ?? null),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => request(app.getHttpServer());
  const credentials = { email: 'amina@example.com', name: 'Amina', password: 'correct-horse' };

  it('registers an applicant without returning the password', async () => {
    const res = await server().post('/auth/register').send(credentials).expect(201);
    expect(res.body).toMatchObject({ email: 'amina@example.com', role: 'APPLICANT' });
    expect(res.body).not.toHaveProperty('password');
    expect([...users.values()][0].password).not.toBe(credentials.password);
  });

  it('rejects a sign-up that tries to choose its own role', async () => {
    await server()
      .post('/auth/register')
      .send({ email: 'sneaky@example.com', name: 'Sneaky', password: 'correct-horse', role: 'OFFICER' })
      .expect(400);
  });

  it('rejects a duplicate email with 409', async () => {
    await server().post('/auth/register').send(credentials).expect(409);
  });

  it('rejects a short password with 400', async () => {
    await server()
      .post('/auth/register')
      .send({ email: 'short@example.com', name: 'Short', password: '123' })
      .expect(400);
  });

  it('rejects a wrong password with 401', async () => {
    await server()
      .post('/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' })
      .expect(401);
  });

  it('logs in, then /auth/me returns the profile for that token', async () => {
    const login = await server()
      .post('/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);
    expect(login.body.access_token).toEqual(expect.any(String));

    const me = await server()
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.access_token}`)
      .expect(200);
    expect(me.body).toMatchObject({ email: credentials.email, role: 'APPLICANT' });
  });

  it('rejects /auth/me without a token', async () => {
    await server().get('/auth/me').expect(401);
  });

  it('stops honouring a token once the account is deleted', async () => {
    const login = await server()
      .post('/auth/login')
      .send({ email: credentials.email, password: credentials.password });
    users.clear();
    await server()
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.access_token}`)
      .expect(401);
  });
});
