import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { dispatch } from '@/lib/webhooks';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.email || !body?.nome) {
    return NextResponse.json({ error: 'email e nome são obrigatórios' }, { status: 400 });
  }

  const { email, nome, cnpj, razao_social, nome_fantasia, regime, uf, municipio, cnae } = body;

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
