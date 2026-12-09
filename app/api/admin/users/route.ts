import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { query } from '@/lib/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const users = await query(
    `SELECT u.id, u.email, u.nome, u.role, u.created_at,
            t.cnpj, t.razao_social, t.nome_fantasia, t.regime, t.uf, t.municipio, t.cnae
     FROM app_users u
     JOIN tenants t ON t.id = u.tenant_id
     ORDER BY u.created_at DESC`,
  );

  return NextResponse.json({ users });
}
