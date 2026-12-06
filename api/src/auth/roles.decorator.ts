import { SetMetadata } from '@nestjs/common';

export type RoleName = 'APPLICANT' | 'OFFICER';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);
