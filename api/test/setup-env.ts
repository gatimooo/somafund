// Loaded before every e2e test file: the app refuses to build without a JWT secret.
process.env.JWT_SECRET ??= 'test-secret-that-is-at-least-32-bytes-long!!';
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
