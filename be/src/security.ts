import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const cookieName = 'alma_admin';
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
export function passwordHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password: string, encoded: string) {
  const [salt, key] = encoded.split(':');
  if (!salt || !key || key.length !== 128) return false;
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(key, 'hex'));
}
