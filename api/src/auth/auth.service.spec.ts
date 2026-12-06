import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwt = { sign: jest.fn().mockReturnValue('signed.token') };
  let prisma: { user: { create: jest.Mock; findUnique: jest.Mock } };
  let service: AuthService;

  beforeEach(() => {
    prisma = { user: { create: jest.fn(), findUnique: jest.fn() } };
    service = new AuthService(prisma as never, jwt as never);
  });

  it('stores a bcrypt hash, never the plain password, and forces the APPLICANT role', async () => {
    prisma.user.create.mockImplementation(async ({ data }) => ({ id: 1, role: 'APPLICANT', ...data }));
    const result = await service.register({
      email: 'Amina@Example.com',
      name: ' Amina ',
      password: 'correct-horse',
    });

    const saved = prisma.user.create.mock.calls[0][0].data;
    expect(saved.password).not.toBe('correct-horse');
    expect(await bcrypt.compare('correct-horse', saved.password)).toBe(true);
    expect(saved.email).toBe('amina@example.com');
    expect(saved.role).toBeUndefined();
    expect(result).not.toHaveProperty('password');
  });

  it('turns a unique-constraint failure into a 409', async () => {
    prisma.user.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 'P2002' }));
    await expect(
      service.register({ email: 'a@b.co', name: 'A', password: 'correct-horse' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('gives the same error for an unknown email and a wrong password', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    const unknown = await service
      .login({ email: 'nobody@b.co', password: 'whatever-1' })
      .catch((e) => e);

    prisma.user.findUnique.mockResolvedValueOnce({
      id: 1, email: 'a@b.co', name: 'A', role: 'APPLICANT',
      password: await bcrypt.hash('right-password', 4),
    });
    const wrong = await service
      .login({ email: 'a@b.co', password: 'wrong-password' })
      .catch((e) => e);

    expect(unknown).toBeInstanceOf(UnauthorizedException);
    expect(wrong).toBeInstanceOf(UnauthorizedException);
    expect(unknown.message).toBe(wrong.message);
  });
});
