import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import { dispatch } from '@/lib/webhooks';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { hashPassword, signSession, buildSessionCookie } from '@/lib/session';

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

  const email    = str(body?.email, 200)?.toLowerCase() ?? null;
  const nome     = str(body?.nome, 200);
  const password = typeof body?.senha === 'string' ? body.senha
                 : typeof body?.password === 'string' ? body.password : '';
  const cnpj     = str(body?.cnpj, 14)?.replace(/\D/g, '').slice(0, 14) ?? null;

  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'E-mail inválido.' }, { status: 400 });
  }
  if (!nome) return NextResponse.json({ error: 'Nome é obrigatório.' }, { status: 400 });
  if (password.length < 6) {
    return NextResponse.json({ error: 'A senha deve ter pelo menos 6 caracteres.' }, { status: 400 });
  }
  if (!cnpj || cnpj.length !== 14) {
    return NextResponse.json({ error: 'CNPJ inválido.' }, { status: 400 });
  }

  const razao_social  = str(body?.razao_social, 300);
  const nome_fantasia = str(body?.nome_fantasia, 300);
  const regime        = str(body?.regime, 40);
  const uf            = str(body?.uf, 2);
  const municipio     = str(body?.municipio, 120);
  const cnae          = str(body?.cnae, 300);

  try {
    // Email already registered? (generic message to limit enumeration)
    const existing = await queryOne<{ id: string }>('SELECT id FROM app_users WHERE email = $1', [email]);
    if (existing) {
      return NextResponse.json(
        { error: 'Não foi possível concluir o cadastro. Verifique os dados ou faça login.' },
        { status: 409 },
      );
    }

    // SEG-001: do NOT auto-join an existing tenant by CNPJ. CNPJ is public, so
    // reusing the tenant would let anyone register under another company's CNPJ
    // and read/alter their data. The first registration for a CNPJ creates the
    // company; further members must come through an invite flow (not self-signup).
    const already = await queryOne<{ id: string }>('SELECT id FROM tenants WHERE cnpj = $1', [cnpj]);
    if (already) {
      return NextResponse.json(
        { error: 'Esta empresa já possui uma conta. Peça um convite ao administrador da conta.' },
        { status: 409 },
      );
    }

    // Create the tenant (company). The unique constraint on cnpj also guards
    // against a race between the check above and this insert.
    let tenantId: string;
    try {
      const tenant = await queryOne<{ id: string }>(
        `INSERT INTO tenants (cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae],
      );
      tenantId = tenant!.id;
    } catch {
      return NextResponse.json(
        { error: 'Esta empresa já possui uma conta. Peça um convite ao administrador da conta.' },
        { status: 409 },
      );
    }

    // Create the owner user of this new tenant
    const user = await queryOne<{ id: string }>(
      `INSERT INTO app_users (tenant_id, email, nome, password_hash, role)
       VALUES ($1, $2, $3, $4, 'owner')
       RETURNING id`,
      [tenantId, email, nome, hashPassword(password)],
    );
    const userId = user!.id;

    // fire-and-forget webhook
    dispatch('user.registered', { id: userId, tenant_id: tenantId, email, nome, cnpj, regime, uf })
      .catch(() => void 0);

    const token = signSession({ uid: userId, tid: tenantId, sv: 0 });
    return NextResponse.json(
      { ok: true, user: { nome, email, regime, uf } },
      { headers: { 'Set-Cookie': buildSessionCookie(token) } },
    );
  } catch (e) {
    console.error('[register]', e);
    return NextResponse.json({ error: 'Erro interno ao cadastrar.' }, { status: 500 });
  }
}
