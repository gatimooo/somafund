import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

function createFakePrisma() {
  const funds = [{ id: 1, title: 'A' }, { id: 2, title: 'B' }];
  const saved: { userId: number; fundId: number; createdAt: Date }[] = [];
  return {
    user: { findUnique: async ({ where }: any) => ({ id: where.id, email: 'u@x.test', name: 'U', role: 'APPLICANT' }) },
    savedFund: {
      create: async ({ data }: any) => {
        if (!funds.some((f) => f.id === data.fundId)) throw Object.assign(new Error('fk'), { code: 'P2003' });
        if (saved.some((s) => s.userId === data.userId && s.fundId === data.fundId)) {
          throw Object.assign(new Error('unique'), { code: 'P2002' });
        }
        saved.push({ ...data, createdAt: new Date() });
      },
      findMany: async ({ where }: any) =>
        saved.filter((s) => s.userId === where.userId).map((s) => ({ ...s, fund: funds.find((f) => f.id === s.fundId) })),
      deleteMany: async ({ where }: any) => {
        const before = saved.length;
        for (let i = saved.length - 1; i >= 0; i--) {
          if (saved[i].userId === where.userId && saved[i].fundId === where.fundId) saved.splice(i, 1);
        }
        return { count: before - saved.length };
      },
    },
    $connect: async () => undefined,
    $disconnect: async () => undefined,
  };
}

describe('Saved funds (e2e)', () => {
  let app: INestApplication;
  let a: string;
  let b: string;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(createFakePrisma())
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    const jwt = app.get(JwtService, { strict: false });
    a = jwt.sign({ sub: 10 });
    b = jwt.sign({ sub: 11 });
  });
  afterEach(async () => app?.close());

  const http = () => request(app.getHttpServer());

  it('requires a token', async () => {
    await http().get('/saved').expect(401);
    await http().put('/saved/1').expect(401);
  });

  it('saves, lists and removes a fund', async () => {
    await http().put('/saved/1').set('Authorization', `Bearer ${a}`).expect(200);
    const list = await http().get('/saved').set('Authorization', `Bearer ${a}`).expect(200);
    expect(list.body.map((f: any) => f.id)).toEqual([1]);
    await http().delete('/saved/1').set('Authorization', `Bearer ${a}`).expect(200);
    const after = await http().get('/saved').set('Authorization', `Bearer ${a}`).expect(200);
    expect(after.body).toEqual([]);
  });

  it('is idempotent when saving twice', async () => {
    await http().put('/saved/2').set('Authorization', `Bearer ${a}`).expect(200);
    await http().put('/saved/2').set('Authorization', `Bearer ${a}`).expect(200);
    const list = await http().get('/saved').set('Authorization', `Bearer ${a}`).expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('keeps each learner list private', async () => {
    await http().put('/saved/1').set('Authorization', `Bearer ${a}`).expect(200);
    const other = await http().get('/saved').set('Authorization', `Bearer ${b}`).expect(200);
    expect(other.body).toEqual([]);
  });

  it('returns 404 for a fund that does not exist', async () => {
    await http().put('/saved/999').set('Authorization', `Bearer ${a}`).expect(404);
  });
});
