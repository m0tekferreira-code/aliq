'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, Trash2, ShieldCheck, Webhook, LogOut, Building2, RefreshCw } from 'lucide-react';

interface User {
  id: string;
  email: string;
  nome: string;
  cnpj: string | null;
  razao_social: string | null;
  nome_fantasia: string | null;
  regime: string | null;
  uf: string | null;
  created_at: string;
}

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples', mei: 'MEI',
  lucro_presumido: 'L. Presumido', lucro_real: 'L. Real',
};

function formatCNPJ(c: string): string {
  const d = c.replace(/\D/g, '');
  if (d.length !== 14) return c;
  return `${d.slice(0,2)}.${d.slice(2,5)}.${d.slice(5,8)}/${d.slice(8,12)}-${d.slice(12)}`;
}

function AdminNav({ onLogout }: { onLogout: () => void }) {
  return (
    <nav style={{ background: '#071d3f', borderBottom: '1px solid rgba(255,255,255,0.08)', position: 'sticky', top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', gap: 24 }}>
        <span style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 18, color: 'white', letterSpacing: '-0.03em', flexShrink: 0 }}>
          Aliq<span style={{ color: '#f5a623' }}>.</span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 6, background: 'rgba(245,166,35,0.15)', border: '1px solid rgba(245,166,35,0.3)' }}>
          <ShieldCheck size={12} color="#f5a623" />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#f5a623', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Admin</span>
        </div>

        <div style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
          <Link href="/admin/usuarios" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.1)' }}>
            <Users size={14} /> Usuários
          </Link>
          <Link href="/admin/webhooks" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>
            <Webhook size={14} /> Webhooks
          </Link>
        </div>

        <button onClick={onLogout} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.55)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
          <LogOut size={14} /> Sair
        </button>
      </div>
    </nav>
  );
}

export default function AdminUsuariosPage() {
  const router = useRouter();
  const [users, setUsers]       = useState<User[]>([]);
  const [loading, setLoading]   = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirm, setConfirm]   = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    const r = await fetch('/api/admin/me');
    if (!r.ok) router.replace('/admin');
  }, [router]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin/users');
      if (!r.ok) { router.replace('/admin'); return; }
      const j = await r.json();
      setUsers(j.users ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    checkAuth().then(() => fetchUsers());
  }, [checkAuth, fetchUsers]);

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin');
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      setUsers(prev => prev.filter(u => u.id !== id));
    } finally {
      setDeleting(null);
      setConfirm(null);
    }
  };

  const thisWeek  = users.filter(u => Date.now() - new Date(u.created_at).getTime() < 7 * 86400_000).length;
  const thisMonth = users.filter(u => {
    const d = new Date(u.created_at);
    const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
  }).length;

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-page, #eef2f9)', fontFamily: 'var(--font-body, sans-serif)' }}>
      <AdminNav onLogout={handleLogout} />

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 80px' }}>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total de usuários', value: users.length, icon: Users },
            { label: 'Esta semana',       value: thisWeek,     icon: Users },
            { label: 'Este mês',          value: thisMonth,    icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} style={{ background: 'white', borderRadius: 14, padding: '20px 24px', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
              <p style={{ margin: '0 0 4px', fontSize: 12, color: '#718096', fontWeight: 500 }}>{label}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontFamily: 'var(--font-heading, sans-serif)', fontSize: 28, fontWeight: 900, color: '#0a1628', letterSpacing: '-0.03em' }}>{value}</span>
                <div style={{ marginLeft: 'auto', width: 36, height: 36, borderRadius: 10, background: '#e8effc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color="#1550c8" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Table header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-heading, sans-serif)', fontSize: 18, fontWeight: 900, color: '#0a1628', letterSpacing: '-0.02em' }}>
            Usuários cadastrados
          </h1>
          <button onClick={fetchUsers} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: '1px solid var(--color-line)', background: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#4a5568' }}>
            <RefreshCw size={13} /> Atualizar
          </button>
        </div>

        {/* Table */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--color-line)', overflow: 'hidden', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#718096', fontSize: 14 }}>
              Carregando…
            </div>
          ) : users.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: '#e8effc', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                <Building2 size={22} color="#1550c8" />
              </div>
              <p style={{ margin: 0, color: '#718096', fontSize: 14 }}>Nenhum usuário cadastrado ainda.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['Usuário', 'CNPJ', 'Regime', 'UF', 'Cadastrado em', ''].map(h => (
                      <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#718096', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: '1px solid var(--color-line)', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => (
                    <tr key={user.id} style={{ borderBottom: idx < users.length - 1 ? '1px solid var(--color-line)' : 'none' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: '#0a1628', fontFamily: 'var(--font-heading, sans-serif)', marginBottom: 2 }}>
                          {user.nome_fantasia || user.razao_social || user.nome}
                        </div>
                        <div style={{ fontSize: 12, color: '#718096' }}>{user.email}</div>
                      </td>
                      <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono, monospace)', fontSize: 12, color: '#4a5568', whiteSpace: 'nowrap' }}>
                        {user.cnpj ? formatCNPJ(user.cnpj) : '—'}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {user.regime ? (
                          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#e8effc', color: '#1550c8', fontFamily: 'var(--font-heading, sans-serif)', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                            {REGIME_LABELS[user.regime] ?? user.regime}
                          </span>
                        ) : '—'}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#4a5568', fontWeight: 600 }}>
                        {user.uf ?? '—'}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 12, color: '#718096', whiteSpace: 'nowrap' }}>
                        {new Date(user.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        {confirm === user.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                            <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>Confirmar?</span>
                            <button
                              onClick={() => handleDelete(user.id)}
                              disabled={deleting === user.id}
                              style={{ padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer' }}
                            >
                              {deleting === user.id ? '…' : 'Sim'}
                            </button>
                            <button onClick={() => setConfirm(null)} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#f1f5f9', color: '#4a5568', border: 'none', cursor: 'pointer' }}>
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirm(user.id)}
                            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8, border: '1px solid #fee2e2', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                          >
                            <Trash2 size={13} /> Excluir
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
