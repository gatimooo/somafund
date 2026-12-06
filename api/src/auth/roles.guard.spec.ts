import { ExecutionContext } from '@nestjs/common';
import { RolesGuard } from './roles.guard';

function contextFor(user: { role: string } | undefined): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function guardRequiring(roles: string[] | undefined) {
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(roles) };
  return new RolesGuard(reflector as never);
}

describe('RolesGuard', () => {
  it('lets anyone through a route that requires no role', () => {
    expect(guardRequiring(undefined).canActivate(contextFor({ role: 'APPLICANT' }))).toBe(true);
  });

  it('blocks an applicant from an officer-only route', () => {
    expect(guardRequiring(['OFFICER']).canActivate(contextFor({ role: 'APPLICANT' }))).toBe(false);
  });

  it('allows an officer on an officer-only route', () => {
    expect(guardRequiring(['OFFICER']).canActivate(contextFor({ role: 'OFFICER' }))).toBe(true);
  });

  it('blocks a request that has no user at all', () => {
    expect(guardRequiring(['OFFICER']).canActivate(contextFor(undefined))).toBe(false);
  });
});
