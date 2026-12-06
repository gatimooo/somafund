// Fail fast: a missing or weak setting stops the app at boot, not at the first request.
export function validateEnv(env: NodeJS.ProcessEnv = process.env) {
  const problems: string[] = [];

  if (!env.DATABASE_URL) problems.push('DATABASE_URL is required');

  const secret = env.JWT_SECRET ?? '';
  if (Buffer.byteLength(secret) < 32) {
    problems.push(
      'JWT_SECRET is required and must be at least 32 bytes (generate one with: openssl rand -base64 32)',
    );
  }

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push('PORT must be a number between 1 and 65535');
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment:\n - ${problems.join('\n - ')}`);
  }
}

export function allowedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const configured = (env.CORS_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  // local dev frontend is always allowed
  return [...new Set([...configured, 'http://localhost:5173'])];
}
