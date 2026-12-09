import { NextResponse } from 'next/server';
import { buildLogoutCookie } from '@/lib/session';

export async function POST() {
  return NextResponse.json({ ok: true }, { headers: { 'Set-Cookie': buildLogoutCookie() } });
}
