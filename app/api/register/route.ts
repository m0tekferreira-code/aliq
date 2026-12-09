import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { dispatch } from '@/lib/webhooks';
import { rateLimit, clientIp } from '@/lib/rate-limit';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;

export async function POST(req: NextRequest) {
  // 10 registrations per hour per IP (anti-spam)
  const rl = rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Muitas solicitações. Tente novamente mais tarde.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body?.email || !body?.nome) {
    return NextResponse.json({ error: 'email e nome são obrigatórios' }, { status: 400 });
  }

  const email = str(body.email, 200);
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'e-mail inválido' }, { status: 400 });
  }
  const nome          = str(body.nome, 200);
  const cnpj          = str(body.cnpj, 14)?.replace(/\D/g, '').slice(0, 14) ?? null;
  const razao_social  = str(body.razao_social, 300);
  const nome_fantasia = str(body.nome_fantasia, 300);
  const regime        = str(body.regime, 40);
  const uf            = str(body.uf, 2);
  const municipio     = str(body.municipio, 120);
  const cnae          = str(body.cnae, 300);

  try {
    const rows = await query<{ id: string }>(
      `INSERT INTO users (email, nome, cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (email) DO UPDATE
         SET nome = EXCLUDED.nome, cnpj = EXCLUDED.cnpj,
             razao_social = EXCLUDED.razao_social, nome_fantasia = EXCLUDED.nome_fantasia,
             regime = EXCLUDED.regime, uf = EXCLUDED.uf,
             municipio = EXCLUDED.municipio, cnae = EXCLUDED.cnae
       RETURNING id`,
      [email, nome, cnpj ?? null, razao_social ?? null, nome_fantasia ?? null,
       regime ?? null, uf ?? null, municipio ?? null, cnae ?? null],
    );

    const userId = rows[0]?.id;

    // fire and forget
    dispatch('user.registered', { id: userId, email, nome, cnpj, regime, uf }).catch(() => void 0);

    return NextResponse.json({ ok: true, id: userId });
  } catch (e) {
    console.error('[register]', e);
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
  }
}
