import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { queryOne } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  // Join user with its tenant (company). Scoped strictly to the session identity.
  const row = await queryOne<{
    nome: string; email: string; role: string;
    cnpj: string; razao_social: string | null; nome_fantasia: string | null;
    regime: string | null; uf: string | null; municipio: string | null; cnae: string | null;
  }>(
    `SELECT u.nome, u.email, u.role,
            t.cnpj, t.razao_social, t.nome_fantasia, t.regime, t.uf, t.municipio, t.cnae
     FROM app_users u
     JOIN tenants t ON t.id = u.tenant_id
     WHERE u.id = $1 AND u.tenant_id = $2`,
    [session.uid, session.tid],
  );

  if (!row) return NextResponse.json({ error: 'Sessão inválida' }, { status: 401 });

  return NextResponse.json({ user: row });
}
