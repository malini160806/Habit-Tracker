import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Render terminates TLS and proxies every request through exactly one hop before it
  // reaches this process. Without this, Express's req.ip (what ThrottlerGuard's
  // default per-IP tracking keys on) returns Render's internal proxy address for
  // EVERY request — meaning every real client would silently share one 120 req/min
  // budget instead of each getting their own. `1` trusts exactly one proxy hop (not
  // an open-ended "trust any X-Forwarded-For", which would let a client spoof its own
  // IP to dodge the limit). Harmless locally (no proxy in front of `npm run start:dev`
  // — Express just falls back to the direct socket address).
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cookieParser());
  const corsOrigins = (config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Life OS 2027 API')
    .setDescription('Backend API for the Life OS 2027 productivity app')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.get<string>('PORT') ?? 3000;
  await app.listen(port, '0.0.0.0');
}
await bootstrap();
