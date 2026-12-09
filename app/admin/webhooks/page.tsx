'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, Webhook, LogOut, ShieldCheck, Plus, Trash2, Play, CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface WebhookRow {
  id: string;
  url: string;
  events: string[];
  secret: string | null;
  description: string | null;
  active: boolean;
  created_at: string;
  deliveries_ok: number;
  deliveries_fail: number;
  last_delivery_at: string | null;
}

const EVENT_OPTIONS = [
  { value: '*',               label: 'Todos os eventos' },
  { value: 'user.registered', label: 'Novo cadastro' },
  { value: 'test',            label: 'Apenas teste' },
];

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
          <Link href="/admin/usuarios" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.6)', textDecoration: 'none' }}>
            <Users size={14} /> Usuários
          </Link>
          <Link href="/admin/webhooks" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.1)' }}>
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

export default function AdminWebhooksPage() {
  const router = useRouter();
  const [hooks, setHooks]           = useState<WebhookRow[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [saving, setSaving]         = useState(false);
  const [deleting, setDeleting]     = useState<string | null>(null);
  const [testing, setTesting]       = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { code: number | null; error: string | null }>>({});
  const [formError, setFormError]   = useState('');

  const [url, setUrl]               = useState('');
  const [description, setDesc]      = useState('');
  const [secret, setSecret]         = useState('');
  const [events, setEvents]         = useState<string[]>(['*']);
  const [showSecret, setShowSecret] = useState(false);

  const fetchHooks = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/admin/webhooks');
      if (!r.ok) { router.replace('/admin'); return; }
      const j = await r.json();
      setHooks(j.webhooks ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetch('/api/admin/me').then(r => { if (!r.ok) router.replace('/admin'); });
    fetchHooks();
  }, [router, fetchHooks]);

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.startsWith('http')) { setFormError('URL deve começar com http:// ou https://'); return; }
    setSaving(true); setFormError('');
    try {
      const r = await fetch('/api/admin/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, description: description || null, secret: secret || null, events }),
      });
      if (r.ok) {
        setUrl(''); setDesc(''); setSecret(''); setEvents(['*']); setShowForm(false);
        fetchHooks();
      } else {
        const j = await r.json();
        setFormError(j.error ?? 'Erro ao salvar');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await fetch(`/api/admin/webhooks/${id}`, { method: 'DELETE' });
      setHooks(prev => prev.filter(h => h.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  const handleToggle = async (id: string, active: boolean) => {
    await fetch(`/api/admin/webhooks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    setHooks(prev => prev.map(h => h.id === id ? { ...h, active: !active } : h));
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    try {
      const r = await fetch(`/api/admin/webhooks/${id}`, { method: 'POST' });
      const j = await r.json();
      setTestResult(prev => ({ ...prev, [id]: { code: j.statusCode, error: j.error } }));
    } finally {
      setTesting(null);
    }
  };

  const toggleEvent = (val: string) => {
    if (val === '*') { setEvents(['*']); return; }
    const next = events.filter(e => e !== '*').includes(val)
      ? events.filter(e => e !== val)
      : [...events.filter(e => e !== '*'), val];
    setEvents(next.length ? next : ['*']);
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-page, #eef2f9)', fontFamily: 'var(--font-body, sans-serif)' }}>
      <AdminNav onLogout={handleLogout} />

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 80px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-heading, sans-serif)', fontSize: 22, fontWeight: 900, color: '#0a1628', letterSpacing: '-0.02em' }}>
              Webhooks
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: '#718096' }}>
              Receba notificações em tempo real quando eventos acontecerem no Aliq.
            </p>
          </div>
          <button
            onClick={() => setShowForm(v => !v)}
            style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', background: '#1550c8', color: 'white', fontSize: 13, fontWeight: 700, fontFamily: 'var(--font-heading, sans-serif)' }}
          >
            {showForm ? <><ChevronUp size={15} /> Cancelar</> : <><Plus size={15} /> Novo webhook</>}
          </button>
        </div>

        {/* Add form */}
        {showForm && (
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--color-line)', padding: '24px', marginBottom: 24, boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
            <h2 style={{ margin: '0 0 20px', fontFamily: 'var(--font-heading, sans-serif)', fontSize: 15, fontWeight: 800, color: '#0a1628' }}>
              Configurar novo webhook
            </h2>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4a5568', marginBottom: 6 }}>URL de destino *</label>
                  <input
                    type="url" value={url} onChange={e => { setUrl(e.target.value); setFormError(''); }} required
                    placeholder="https://hooks.slack.com/services/…"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: 8, border: `2px solid ${formError ? '#dc2626' : '#e2e8f0'}`, fontSize: 13, outline: 'none', fontFamily: 'var(--font-mono, monospace)' }}
                  />
                  {formError && <p style={{ margin: '4px 0 0', fontSize: 12, color: '#dc2626' }}>{formError}</p>}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4a5568', marginBottom: 6 }}>Descrição</label>
                  <input
                    type="text" value={description} onChange={e => setDesc(e.target.value)}
                    placeholder="Ex: Slack #cadastros"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: 8, border: '2px solid #e2e8f0', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4a5568', marginBottom: 6 }}>
                    Secret <span style={{ fontWeight: 400, color: '#a0aec0' }}>(opcional — para verificar assinatura)</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showSecret ? 'text' : 'password'} value={secret} onChange={e => setSecret(e.target.value)}
                      placeholder="Chave secreta"
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 40px 10px 14px', borderRadius: 8, border: '2px solid #e2e8f0', fontSize: 13, outline: 'none', fontFamily: 'var(--font-mono, monospace)' }}
                    />
                    <button type="button" onClick={() => setShowSecret(v => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#718096', fontSize: 12 }}>
                      {showSecret ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Events */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4a5568', marginBottom: 8 }}>Eventos</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {EVENT_OPTIONS.map(opt => {
                    const active = events.includes(opt.value);
                    return (
                      <button
                        key={opt.value} type="button"
                        onClick={() => toggleEvent(opt.value)}
                        style={{
                          padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                          border: `2px solid ${active ? '#1550c8' : '#e2e8f0'}`,
                          background: active ? '#e8effc' : 'white',
                          color: active ? '#1550c8' : '#718096',
                          fontFamily: 'var(--font-heading, sans-serif)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Info box */}
              <div style={{ padding: '12px 14px', borderRadius: 8, background: '#e8effc', border: '1px solid #c3d3f7', fontSize: 12, color: '#1550c8', lineHeight: 1.5 }}>
                <strong>Formato do payload:</strong> JSON com <code style={{ background: 'rgba(21,80,200,0.1)', padding: '1px 5px', borderRadius: 4 }}>id</code>, <code style={{ background: 'rgba(21,80,200,0.1)', padding: '1px 5px', borderRadius: 4 }}>event</code>, <code style={{ background: 'rgba(21,80,200,0.1)', padding: '1px 5px', borderRadius: 4 }}>timestamp</code> e <code style={{ background: 'rgba(21,80,200,0.1)', padding: '1px 5px', borderRadius: 4 }}>data</code>.
                Se informar um secret, o header <code style={{ background: 'rgba(21,80,200,0.1)', padding: '1px 5px', borderRadius: 4 }}>X-Aliq-Signature</code> trará o HMAC-SHA256.
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowForm(false)} style={{ padding: '10px 18px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', fontSize: 13, fontWeight: 600, color: '#4a5568', cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: saving ? '#94a3b8' : '#1550c8', color: 'white', fontSize: 13, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-heading, sans-serif)' }}>
                  {saving ? 'Salvando…' : 'Salvar webhook'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Webhooks list */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--color-line)', overflow: 'hidden', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#718096', fontSize: 14 }}>Carregando…</div>
          ) : hooks.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: '#e8effc', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                <Webhook size={22} color="#1550c8" />
              </div>
              <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 14, color: '#0a1628' }}>Nenhum webhook configurado</p>
              <p style={{ margin: 0, fontSize: 13, color: '#718096' }}>Clique em "Novo webhook" para começar.</p>
            </div>
          ) : (
            hooks.map((hook, idx) => {
              const result = testResult[hook.id];
              return (
                <div key={hook.id} style={{ padding: '20px 24px', borderBottom: idx < hooks.length - 1 ? '1px solid var(--color-line)' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>

                    {/* Status dot */}
                    <div style={{ marginTop: 2, width: 10, height: 10, borderRadius: '50%', background: hook.active ? '#059669' : '#94a3b8', flexShrink: 0 }} />

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        <code style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 13, color: '#0a1628', fontWeight: 600, wordBreak: 'break-all' }}>
                          {hook.url}
                        </code>
                        {!hook.active && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#f1f5f9', color: '#94a3b8', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Inativo</span>
                        )}
                      </div>
                      {hook.description && (
                        <p style={{ margin: '0 0 8px', fontSize: 12, color: '#718096' }}>{hook.description}</p>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                        {hook.events.map(ev => (
                          <span key={ev} style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#e8effc', color: '#1550c8', fontFamily: 'var(--font-heading, sans-serif)' }}>
                            {EVENT_OPTIONS.find(o => o.value === ev)?.label ?? ev}
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#a0aec0' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle size={11} color="#059669" /> {hook.deliveries_ok} ok
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <XCircle size={11} color="#dc2626" /> {hook.deliveries_fail} falha
                        </span>
                        {hook.last_delivery_at && (
                          <span>Último disparo: {new Date(hook.last_delivery_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                        )}
                      </div>

                      {/* Test result */}
                      {result && (
                        <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: result.error || (result.code && result.code >= 400) ? '#fef2f2' : '#ecfdf5', border: `1px solid ${result.error || (result.code && result.code >= 400) ? '#fca5a5' : '#6ee7b7'}`, fontSize: 12, color: result.error || (result.code && result.code >= 400) ? '#dc2626' : '#059669', fontFamily: 'var(--font-mono, monospace)' }}>
                          {result.error ? `Erro: ${result.error}` : `HTTP ${result.code}`}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => handleTest(hook.id)}
                        disabled={testing === hook.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: '#4a5568', cursor: testing === hook.id ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600 }}
                      >
                        <Play size={12} /> {testing === hook.id ? '…' : 'Testar'}
                      </button>
                      <button
                        onClick={() => handleToggle(hook.id, hook.active)}
                        style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: 'white', color: hook.active ? '#dc2626' : '#059669', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                      >
                        {hook.active ? 'Pausar' : 'Ativar'}
                      </button>
                      <button
                        onClick={() => handleDelete(hook.id)}
                        disabled={deleting === hook.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 10px', borderRadius: 8, border: '1px solid #fee2e2', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 12 }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Docs hint */}
        <div style={{ marginTop: 20, padding: '14px 18px', borderRadius: 12, background: '#e8effc', border: '1px solid #c3d3f7', fontSize: 13, color: '#1550c8', lineHeight: 1.6 }}>
          <strong>Dica:</strong> Para receber notificações no <strong>Discord</strong>, crie um Webhook no canal e cole a URL aqui.
          Para o <strong>Slack</strong>, use um Incoming Webhook. Para qualquer endpoint HTTP POST, funciona direto.
        </div>
      </main>
    </div>
  );
}
