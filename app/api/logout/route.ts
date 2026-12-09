import { NextResponse } from 'next/server';
import { getSession, buildLogoutCookie } from '@/lib/session';
import { query } from '@/lib/db';

export async function POST() {
  // Revoke the token server-side by bumping session_version. A captured copy of
  // the old cookie will no longer match and requireUser() will reject it.
  const s = await getSession();
  if (s) {
    await query('UPDATE app_users SET session_version = session_version + 1 WHERE id = $1', [s.uid])
      .catch(() => void 0);
  }
  return NextResponse.json({ ok: true }, { headers: { 'Set-Cookie': buildLogoutCookie() } });
}
