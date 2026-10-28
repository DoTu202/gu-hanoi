import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

/**
 * HTTP setup shared by `main.ts` and the e2e tests, so the tests run the same
 * stack as production. Swagger stays in `main.ts` (not part of the API).
 */
export function configureApp(app: NestExpressApplication): void {
  // Behind one reverse proxy (Render, Railway, Nginx): read the client IP from
  // X-Forwarded-For. Without it every request has the proxy's IP, and the
  // login rate limit (ThrottlerGuard) would lock out all users together.
  app.set('trust proxy', 1);
  // Security headers. Production serves only JSON, so the default CSP fits;
  // outside production it is off because Swagger UI (/api/docs) runs inline scripts.
  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === 'production' ? undefined : false,
    }),
  );
  app.enableCors({ origin: true, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
