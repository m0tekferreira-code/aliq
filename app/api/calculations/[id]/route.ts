import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { query } from '@/lib/db';

// DELETE a single calculation — only if it belongs to the session's tenant.
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { id } = await params;

  // Tenant isolation: the WHERE clause binds both id AND tenant_id, so a user
  // can never delete another tenant's record even if they guess the UUID.
  const deleted = await query(
    'DELETE FROM calculations WHERE id = $1 AND tenant_id = $2 RETURNING id',
    [id, session.tid],
  );

  if (deleted.length === 0) {
    return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
