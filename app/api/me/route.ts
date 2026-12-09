import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/session';
import { queryOne } from '@/lib/db';

export async function GET() {
  // requireUser validates signature + user existence + session_version (revocation)
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  // Company data for this tenant.
  const company = await queryOne<{
    cnpj: string; razao_social: string | null; nome_fantasia: string | null;
    regime: string | null; uf: string | null; municipio: string | null; cnae: string | null;
  }>(
    `SELECT cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae
     FROM tenants WHERE id = $1`,
    [u.tid],
  );

  if (!company) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 });

  return NextResponse.json({ user: { nome: u.nome, email: u.email, role: u.role, ...company } });
}
