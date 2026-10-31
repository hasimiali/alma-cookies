import { Body, CanActivate, Controller, ExecutionContext, Get, Injectable, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import { Database } from './database';
import { cookieName, hashToken, passwordHash, verifyPassword } from './security';
import { loginSchema } from './validation';

export type AdminRequest = Request & { adminId: string };
// Equal-cost password verification even when an email does not exist.
const dummyHash = passwordHash(randomBytes(32).toString('hex'));
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/api/admin' });

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly db: Database) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const token = req.cookies?.[cookieName];
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new UnauthorizedException();
    const session = await this.db.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { admin: true } });
    if (!session || session.expiresAt <= new Date() || !session.admin.active) throw new UnauthorizedException();
    req.adminId = session.adminId;
    return true;
  }
}

@Controller('api/admin/auth')
export class AuthController {
  constructor(private readonly db: Database) {}
  @Post('login')
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
    const input = loginSchema.parse(body);
    const admin = await this.db.admin.findUnique({ where: { email: input.email } });
    const valid = verifyPassword(input.password, admin?.passwordHash ?? dummyHash);
    if (!admin || !valid || !admin.active) throw new UnauthorizedException('Email atau kata sandi tidak sesuai');
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
    await this.db.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
      await tx.session.create({ data: { tokenHash: hashToken(token), adminId: admin.id, expiresAt } });
      await tx.audit.create({ data: { actorId: admin.id, action: 'LOGIN', entityId: admin.id, detail: {} } });
    });
    res.cookie(cookieName, token, { ...cookieOptions(), expires: expiresAt });
    return { email: admin.email };
  }
  @Get('me')
  @UseGuards(AdminGuard)
  async me(@Req() req: AdminRequest) {
    return this.db.admin.findUnique({ where: { id: req.adminId }, select: { email: true } });
  }
  @Post('logout')
  @UseGuards(AdminGuard)
  async logout(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response) {
    await this.db.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { tokenHash: hashToken(req.cookies[cookieName]) } });
      await tx.audit.create({ data: { actorId: req.adminId, action: 'LOGOUT', entityId: req.adminId, detail: {} } });
    });
    res.clearCookie(cookieName, cookieOptions());
    return { ok: true };
  }
}
