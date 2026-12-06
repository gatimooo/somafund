// Prisma reports constraint failures with a code on the error.
// P2002 = unique constraint, P2003 = foreign key, P2025 = record not found.
export function prismaErrorCode(e: unknown): string | undefined {
  if (typeof e === 'object' && e !== null && 'code' in e) {
    const code = (e as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

export const isUniqueViolation = (e: unknown) => prismaErrorCode(e) === 'P2002';
