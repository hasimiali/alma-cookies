import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { passwordHash } from './security';
import { z } from 'zod';

async function main() {
  // Supply via private environment, never command-line arguments or source control.
  const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
  const password = z.string().min(16).max(256).parse(process.env.ADMIN_PASSWORD);
  const db = new PrismaClient();
  try {
    await db.$transaction(async (tx) => {
      const admin = await tx.admin.create({ data: { email, passwordHash: passwordHash(password) } });
      await tx.audit.create({ data: { actorId: admin.id, action: 'PROVISION_ADMIN', entityId: admin.id, detail: {} } });
    });
    console.log('Private admin created. Clear ADMIN_PASSWORD from your environment.');
  } finally { await db.$disconnect(); }
}
main().catch(() => { console.error('Provisioning failed. Check environment, existing email, and database connection.'); process.exitCode = 1; });
