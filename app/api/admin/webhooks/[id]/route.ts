import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { query, queryOne } from '@/lib/db';
import { assertPublicUrl } from '@/lib/ssrf';
import { createHmac } from 'crypto';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { id } = await params;
  await query('DELETE FROM webhooks WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}

// PATCH /api/admin/webhooks/[id] with body { active: true|false }
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { id } = await params;
  const body   = await req.json().catch(() => null);

  if (typeof body?.active === 'boolean') {
    await query('UPDATE webhooks SET active = $1 WHERE id = $2', [body.active, id]);
  }

  return NextResponse.json({ ok: true });
}

// POST /api/admin/webhooks/[id]/test → actually use action query param: ?action=test
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { id } = await params;
  const hook = await queryOne<{ url: string; secret: string | null }>(
    'SELECT url, secret FROM webhooks WHERE id = $1',
    [id],
  );
  if (!hook) return NextResponse.json({ error: 'Webhook não encontrado' }, { status: 404 });

  const payload = JSON.stringify({
    id:        `test_${Date.now()}`,
    event:     'test',
    timestamp: new Date().toISOString(),
    data:      { message: 'Teste de webhook do Aliq. Tudo funcionando!' },
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent':   'Aliq-Webhooks/1.0',
    'X-Aliq-Event': 'test',
  };
  if (hook.secret) {
    const sig = createHmac('sha256', hook.secret).update(payload).digest('hex');
    headers['X-Aliq-Signature'] = `sha256=${sig}`;
  }

  let statusCode: number | null = null;
  let errorMsg: string | null   = null;
  let responseBody              = '';

  try {
    await assertPublicUrl(hook.url); // SSRF guard
    const res = await fetch(hook.url, {
      method: 'POST', headers, body: payload,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    statusCode  = res.status;
    responseBody = await res.text().catch(() => '');
  } catch (e) {
    errorMsg = e instanceof Error ? e.message : String(e);
  }

  return NextResponse.json({ statusCode, error: errorMsg, response: responseBody.slice(0, 500) });
}
