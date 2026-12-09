import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/session';
import { query, queryOne } from '@/lib/db';

const MAX_INPUT_BYTES = 4000; // cap stored input to avoid storage abuse

// GET — list the calculations of the authenticated tenant only.
export async function GET() {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const rows = await query(
    `SELECT id, faturamento, regime, delta_percent, delta_absolute, created_at
     FROM calculations
     WHERE tenant_id = $1
     ORDER BY created_at DESC
     LIMIT 100`,
    [u.tid],
  );

  return NextResponse.json({ calculations: rows });
}

// POST — save a calculation, scoped to the authenticated tenant/user.
export async function POST(req: NextRequest) {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const body = await req.json().catch(() => null);

  const faturamento    = Number(body?.faturamento);
  const regime         = typeof body?.regime === 'string' ? body.regime.slice(0, 40) : '';
  const delta_percent  = Number(body?.deltaPercent);
  const delta_absolute = Number(body?.deltaAbsolute);

  if (!Number.isFinite(faturamento) || faturamento <= 0 || !regime
      || !Number.isFinite(delta_percent) || !Number.isFinite(delta_absolute)) {
    return NextResponse.json({ error: 'Dados de cálculo inválidos.' }, { status: 400 });
  }

  // Keep stored input small and bounded (SEG reforço #4).
  let input: unknown = null;
  if (body?.input && typeof body.input === 'object') {
    const s = JSON.stringify(body.input);
    if (s.length <= MAX_INPUT_BYTES) input = body.input;
  }

  const row = await queryOne<{ id: string; created_at: string }>(
    `INSERT INTO calculations (tenant_id, user_id, faturamento, regime, delta_percent, delta_absolute, input)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, created_at`,
    [u.tid, u.uid, faturamento, regime, delta_percent, delta_absolute, input],
  );

  return NextResponse.json({ ok: true, id: row!.id, created_at: row!.created_at });
}

// DELETE (no id) — clear all calculations of the authenticated tenant.
export async function DELETE() {
  const u = await requireUser();
  if (!u) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  await query('DELETE FROM calculations WHERE tenant_id = $1', [u.tid]);
  return NextResponse.json({ ok: true });
}
