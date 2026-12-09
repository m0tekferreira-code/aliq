import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { query } from '@/lib/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const users = await query(
    `SELECT id, email, nome, cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae,
            created_at
     FROM users
     ORDER BY created_at DESC`,
  );

  return NextResponse.json({ users });
}
