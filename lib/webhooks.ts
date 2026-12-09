import { createHmac } from 'crypto';
import { query } from './db';
import { assertPublicUrl } from './ssrf';

interface WebhookRow {
  id: string;
  url: string;
  events: string[];
  secret: string | null;
}

export async function dispatch(event: string, data: unknown): Promise<void> {
  let hooks: WebhookRow[];
  try {
    hooks = await query<WebhookRow>(
      `SELECT id, url, events, secret FROM webhooks
       WHERE active = TRUE
         AND (events @> ARRAY['*']::text[] OR events @> ARRAY[$1]::text[])`,
      [event],
    );
  } catch {
    return; // DB unavailable — don't block the caller
  }

  const id      = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const payload = JSON.stringify({ id, event, timestamp: new Date().toISOString(), data });

  for (const hook of hooks) {
    // fire and forget — no await
    deliverOne(hook, event, payload).catch(() => void 0);
  }
}

async function deliverOne(hook: WebhookRow, event: string, payload: string): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent':   'Aliq-Webhooks/1.0',
    'X-Aliq-Event': event,
  };
  if (hook.secret) {
    const sig = createHmac('sha256', hook.secret).update(payload).digest('hex');
    headers['X-Aliq-Signature'] = `sha256=${sig}`;
  }

  let statusCode: number | null = null;
  let errorMsg: string | null   = null;

  try {
    await assertPublicUrl(hook.url); // SSRF guard: refuse internal targets
    const res = await fetch(hook.url, {
      method:   'POST',
      headers,
      body:     payload,
      redirect: 'manual', // don't follow redirects into internal hosts
      signal:   AbortSignal.timeout(10_000),
    });
    statusCode = res.status;
  } catch (e) {
    errorMsg = e instanceof Error ? e.message : String(e);
  }

  try {
    await query(
      `INSERT INTO webhook_deliveries (webhook_id, event, payload, status_code, error)
       VALUES ($1, $2, $3, $4, $5)`,
      [hook.id, event, payload, statusCode, errorMsg],
    );
  } catch { /* logging failure is non-fatal */ }
}
