import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { signToken, buildAuthCookie, buildLogoutCookie } from '@/lib/admin-auth';
import { rateLimit, rateLimitReset, clientIp } from '@/lib/rate-limit';

// Max 5 attempts per 15 minutes per IP (brute-force protection)
const MAX_ATTEMPTS = 5;
const WINDOW_MS     = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  const ip  = clientIp(req);
  const key = `admin-login:${ip}`;

  const rl = rateLimit(key, MAX_ATTEMPTS, WINDOW_MS);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Muitas tentativas. Tente novamente em ${Math.ceil(rl.retryAfter / 60)} minuto(s).` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    );
  }

  const body = await req.json().catch(() => null);
  const password = body?.password ?? '';

  const adminPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!adminPassword) {
    return NextResponse.json({ error: 'Admin não configurado' }, { status: 503 });
  }

  let valid = false;
  try {
    const a = Buffer.from(password.padEnd(64).slice(0, 64));
    const b = Buffer.from(adminPassword.padEnd(64).slice(0, 64));
    valid = timingSafeEqual(a, b) && password === adminPassword;
  } catch {
    valid = false;
  }

  if (!valid) {
    return NextResponse.json({ error: 'Senha incorreta' }, { status: 401 });
  }

  // successful login — clear the attempt counter
  rateLimitReset(key);

  const token = signToken({ role: 'admin' });
  return NextResponse.json({ ok: true }, {
    headers: { 'Set-Cookie': buildAuthCookie(token) },
  });
}

export async function DELETE(_req: NextRequest) {
  return NextResponse.json({ ok: true }, {
    headers: { 'Set-Cookie': buildLogoutCookie() },
  });
}
