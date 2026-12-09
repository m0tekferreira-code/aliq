import type { NextRequest } from 'next/server';

interface Bucket { count: number; resetAt: number; }

// In-memory store. Fine for a single PM2 fork instance; resets on restart
// (acceptable for brute-force / spam mitigation).
const store = new Map<string, Bucket>();

// occasional cleanup to avoid unbounded growth
let lastSweep = Date.now();
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, b] of store) if (now > b.resetAt) store.delete(k);
}

export interface RateResult { ok: boolean; retryAfter: number; remaining: number; }

/**
 * Fixed-window rate limiter.
 * @param key     unique bucket key (e.g. `login:${ip}`)
 * @param limit   max requests allowed per window
 * @param windowMs window length in milliseconds
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  const now = Date.now();
  sweep(now);
  const b = store.get(key);
  if (!b || now > b.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0, remaining: limit - 1 };
  }
  b.count++;
  if (b.count > limit) {
    return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000), remaining: 0 };
  }
  return { ok: true, retryAfter: 0, remaining: limit - b.count };
}

/** Reset a bucket (e.g. after a successful login). */
export function rateLimitReset(key: string): void {
  store.delete(key);
}

/** Best-effort client IP from proxy headers (Caddy sets X-Forwarded-For). */
export function clientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}
