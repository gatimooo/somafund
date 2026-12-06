import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { allowedOrigins } from './config/env';

// Shared by main.ts and the e2e tests so tests run with the real pipes and headers.
export function configureApp(app: INestApplication) {
  // Behind Render's proxy every request would look like one client, which
  // would break per-client rate limiting. Trust the first proxy hop.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.use(helmet());
  app.enableCors({ origin: allowedOrigins() });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unknown fields
      forbidNonWhitelisted: true, // and reject requests that send them
      transform: true,
    }),
  );
}
