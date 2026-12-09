import { randomBytes, scryptSync, timingSafeEqual, createHmac } from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'aliq_session';
const MAX_AGE = 30 * 24 * 60 * 60; // 30 days (seconds)

function secret(): string {
  const s = process.env.SESSION_SECRET;
  // Fail closed — the repo is public; never fall back to a known value.
  if (!s || s.length < 16) throw new Error('SESSION_SECRET não configurado (mínimo 16 caracteres)');
  return s;
}

// ── Password hashing (scrypt, dependency-free) ───────────────────────────────

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = (stored ?? '').split(':');
  if (!saltHex || !hashHex) return false;
  try {
    const hash = Buffer.from(hashHex, 'hex');
    const test = scryptSync(password, Buffer.from(saltHex, 'hex'), hash.length);
    return hash.length === test.length && timingSafeEqual(hash, test);
  } catch {
    return false;
  }
}

// ── Session token (signed, stateless) ────────────────────────────────────────

export interface Session { uid: string; tid: string; }

export function signSession(payload: Session): string {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig  = createHmac('sha256', secret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token: string): Session | null {
  const dot = token.lastIndexOf('.');
  if (dot < 0) return null;
  const data = token.slice(0, dot);
  const sig  = token.slice(dot + 1);
  const expected = createHmac('sha256', secret()).update(data).digest('base64url');
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const p = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (Date.now() - p.iat > MAX_AGE * 1000) return null;
    if (!p.uid || !p.tid) return null;
    return { uid: p.uid, tid: p.tid };
  } catch {
    return null;
  }
}

/** Reads and verifies the session cookie. Returns null if absent/invalid. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export function buildSessionCookie(token: string): string {
  return `${COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax; Secure`;
}

export function buildLogoutCookie(): string {
  return `${COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax; Secure`;
}
