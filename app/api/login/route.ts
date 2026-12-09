import { NextRequest, NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { rateLimit, rateLimitReset, clientIp } from '@/lib/rate-limit';
import { verifyPassword, signSession, buildSessionCookie } from '@/lib/session';

export async function POST(req: NextRequest) {
  const ip  = clientIp(req);
  const key = `login:${ip}`;

  // 8 attempts / 15 min per IP (brute-force protection)
  const rl = rateLimit(key, 8, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Muitas tentativas. Tente novamente em ${Math.ceil(rl.retryAfter / 60)} minuto(s).` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    );
  }

  const body     = await req.json().catch(() => null);
  const email    = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.senha === 'string' ? body.senha
                 : typeof body?.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ error: 'Informe e-mail e senha.' }, { status: 400 });
  }

  const user = await queryOne<{
    id: string; tenant_id: string; nome: string; password_hash: string; session_version: number;
  }>('SELECT id, tenant_id, nome, password_hash, session_version FROM app_users WHERE email = $1', [email]);

  // Same generic message whether the email exists or the password is wrong
  // (avoids user enumeration). verifyPassword is still run on a dummy hash to
  // keep timing roughly constant.
  const dummy = 'ffffffffffffffffffffffffffffffff:ffffffffffffffffffffffffffffffff';
  const ok = user
    ? verifyPassword(password, user.password_hash)
    : (verifyPassword(password, dummy), false);

  if (!user || !ok) {
    return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 });
  }

  rateLimitReset(key);

  const token = signSession({ uid: user.id, tid: user.tenant_id, sv: Number(user.session_version) });
  return NextResponse.json(
    { ok: true, user: { nome: user.nome } },
    { headers: { 'Set-Cookie': buildSessionCookie(token) } },
  );
}
