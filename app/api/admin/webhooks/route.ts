import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { query } from '@/lib/db';
import { assertPublicUrl } from '@/lib/ssrf';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const webhooks = await query(
    `SELECT w.id, w.url, w.events, w.secret, w.description, w.active, w.created_at,
            COUNT(d.id) FILTER (WHERE d.status_code BETWEEN 200 AND 299) AS deliveries_ok,
            COUNT(d.id) FILTER (WHERE d.status_code IS NULL OR d.status_code >= 400)  AS deliveries_fail,
            MAX(d.delivered_at) AS last_delivery_at
     FROM webhooks w
     LEFT JOIN webhook_deliveries d ON d.webhook_id = w.id
     GROUP BY w.id
     ORDER BY w.created_at DESC`,
  );

  return NextResponse.json({ webhooks });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body?.url) return NextResponse.json({ error: 'URL é obrigatória' }, { status: 400 });

  const { url, events = ['*'], secret, description } = body;

  // SSRF guard: reject internal/loopback targets at creation time
  try {
    await assertPublicUrl(url);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'URL inválida' }, { status: 400 });
  }

  const rows = await query<{ id: string }>(
    `INSERT INTO webhooks (url, events, secret, description)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [url, events, secret ?? null, description ?? null],
  );

  return NextResponse.json({ ok: true, id: rows[0]?.id });
}
