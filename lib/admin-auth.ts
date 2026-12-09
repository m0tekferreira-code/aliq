import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'aliq_admin';
const MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

function secret(): string {
  const s = process.env.ADMIN_SECRET;
  // Fail closed: never fall back to a known value. Since this repo is public,
  // a hardcoded fallback would let anyone forge admin session cookies.
  if (!s || s.length < 16) {
    throw new Error('ADMIN_SECRET não configurado (mínimo 16 caracteres)');
  }
  return s;
}

export function signToken(payload: Record<string, unknown>): string {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig  = createHmac('sha256', secret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): Record<string, unknown> | null {
  const dot = token.lastIndexOf('.');
  if (dot < 0) return null;
  const data = token.slice(0, dot);
  const sig  = token.slice(dot + 1);
  const expected = createHmac('sha256', secret()).update(data).digest('base64url');
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (Date.now() - payload.iat > MAX_AGE * 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<Record<string, unknown> | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function buildAuthCookie(token: string): string {
  return `${COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax; Secure`;
}

export function buildLogoutCookie(): string {
  return `${COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`;
}
