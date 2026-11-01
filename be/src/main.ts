import 'reflect-metadata';
import 'dotenv/config';
import { ArgumentsHost, Catch, Controller, ExceptionFilter, Get, HttpException, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AdminGuard, AuthController } from './auth';
import { Database } from './database';
import { InventoryController } from './inventory';
import { OperationsController, PublicCatalogController } from './operations';

@Catch()
class Errors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (error instanceof ZodError) return res.status(400).json({ message: error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') });
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2003'].includes(error.code)) return res.status(409).json({ message: 'Data duplikat atau referensi tidak valid. Periksa daftar sebelum mencoba lagi.' });
    if (error instanceof HttpException) return res.status(error.getStatus()).json({ message: error.message });
    console.error(error instanceof Error ? error.name : 'Unknown backend error');
    return res.status(500).json({ message: 'Layanan tidak tersedia. Periksa kembali data sebelum mengulang transaksi.' });
  }
}
@Controller('api')
class HealthController {
  constructor(private readonly db: Database) {}
  @Get('health')
  async health() { await this.db.$queryRaw`SELECT 1`; return { ok: true }; }
}
@Module({ controllers: [AuthController, InventoryController, HealthController, OperationsController, PublicCatalogController], providers: [Database, AdminGuard] })
class AppModule {}

async function bootstrap() {
  const origin = process.env.APP_ORIGIN;
  if (!origin || new URL(origin).origin !== origin) throw new Error('APP_ORIGIN must be an exact origin without trailing slash');
  if (process.env.NODE_ENV === 'production' && !origin.startsWith('https://')) throw new Error('Production requires HTTPS');
  const app = await NestFactory.create(AppModule);
  app.getHttpAdapter().getInstance().set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
  app.use(helmet());
  app.use(cookieParser());
  app.use('/api/admin', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    // Exact-origin verification protects every mutation, including login CSRF.
    // No cross-origin API access or wildcard CORS is enabled.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin !== origin) return res.status(403).json({ message: 'Origin tidak diizinkan' });
    next();
  });
  app.use('/api/admin/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false }));
  app.useGlobalFilters(new Errors());
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 4000), process.env.HOST ?? '127.0.0.1');
}
void bootstrap();
