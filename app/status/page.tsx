'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

interface ServiceStatus {
  status: 'online' | 'offline' | 'checking';
  latency: number | null;
}

interface StatusData {
  services: {
    app:        ServiceStatus;
    mcp_server: ServiceStatus;
  };
  timestamp: string;
}

const SERVICE_META: Record<string, { label: string; desc: string }> = {
  app:        { label: 'Aplicação',    desc: 'Next.js — landing, dashboard, calculadora' },
  mcp_server: { label: 'MCP Server',   desc: 'Ferramentas de IA — aliq.superasys.com.br/mcp' },
};

function Dot({ status }: { status: ServiceStatus['status'] }) {
  const color = status === 'online' ? '#059669' : status === 'offline' ? '#dc2626' : '#f5a623';
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: 12, height: 12, flexShrink: 0 }}>
      <span style={{
        position: 'absolute', inset: 0, borderRadius: '50%', background: color, opacity: 0.3,
        animation: status === 'online' ? 'ping 1.4s cubic-bezier(0,0,0.2,1) infinite' : 'none',
      }} />
      <span style={{ position: 'relative', borderRadius: '50%', width: 12, height: 12, background: color }} />
    </span>
  );
}

function StatusBadge({ status }: { status: ServiceStatus['status'] }) {
  const map = {
    online:   { label: 'Online',       color: '#059669', bg: '#ecfdf5' },
    offline:  { label: 'Offline',      color: '#dc2626', bg: '#fef2f2' },
    checking: { label: 'Verificando…', color: '#d97706', bg: '#fffbeb' },
  } as const;
  const s = map[status];
  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: s.bg, color: s.color, fontFamily: 'var(--font-heading, sans-serif)', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
      {s.label}
    </span>
  );
}

export default function StatusPage() {
  const [data, setData] = useState<StatusData | null>(null);
  const [checking, setChecking] = useState(true);
  const [countdown, setCountdown] = useState(30);

  const check = useCallback(async () => {
    setChecking(true);
    setCountdown(30);
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      const json = await res.json();
      setData(json);
    } catch {
      /* ignore */
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => { check(); }, [check]);

  // countdown + auto-refresh
  useEffect(() => {
    const tick = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { check(); return 30; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [check]);

  const allOnline = data
    ? Object.values(data.services).every(s => s.status === 'online')
    : false;

  const services = data
    ? Object.entries(data.services) as [string, ServiceStatus][]
    : (Object.keys(SERVICE_META).map(k => [k, { status: 'checking' as const, latency: null }]) as [string, ServiceStatus][]);

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-page)', fontFamily: 'var(--font-body, sans-serif)' }}>

      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
      `}</style>

      {/* Nav */}
      <nav style={{ background: '#071d3f', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 18, color: 'white', textDecoration: 'none', letterSpacing: '-0.03em' }}>
            Aliq<span style={{ color: '#f5a623' }}>.</span>
          </Link>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <Link href="/docs"      style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Docs</Link>
            <Link href="/changelog" style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Changelog</Link>
            <Link href="/entrar"    style={{ fontSize: 13, fontWeight: 600, color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.1)', padding: '6px 14px', borderRadius: 8 }}>Entrar</Link>
          </div>
        </div>
      </nav>

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px 80px' }}>

        {/* Global banner */}
        <div style={{
          borderRadius: 16, padding: '20px 24px', marginBottom: 32,
          background: checking ? '#fffbeb' : allOnline ? '#ecfdf5' : '#fef2f2',
          border: `1px solid ${checking ? '#fde68a' : allOnline ? '#6ee7b7' : '#fca5a5'}`,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          {!checking && <Dot status={allOnline ? 'online' : 'offline'} />}
          <div>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 15, fontFamily: 'var(--font-heading, sans-serif)', color: checking ? '#92400e' : allOnline ? '#065f46' : '#991b1b' }}>
              {checking
                ? 'Verificando serviços…'
                : allOnline
                  ? 'Todos os serviços estão operacionais'
                  : 'Algum serviço está fora do ar'}
            </p>
            {data && (
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#718096' }}>
                Última verificação: {new Date(data.timestamp).toLocaleTimeString('pt-BR')}
                {' · '}próxima em {countdown}s
              </p>
            )}
          </div>
          <button
            onClick={check}
            style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 600, padding: '7px 14px', borderRadius: 8, border: '1px solid currentColor', background: 'transparent', cursor: 'pointer', color: checking ? '#92400e' : allOnline ? '#059669' : '#dc2626', fontFamily: 'var(--font-heading, sans-serif)' }}
          >
            Atualizar
          </button>
        </div>

        {/* Service rows */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--color-line)', overflow: 'hidden', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          {services.map(([key, svc], idx) => {
            const meta = SERVICE_META[key];
            return (
              <div key={key} style={{
                padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 16,
                borderBottom: idx < services.length - 1 ? '1px solid var(--color-line)' : 'none',
              }}>
                <Dot status={checking ? 'checking' : svc.status} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14, fontFamily: 'var(--font-heading, sans-serif)', color: '#0a1628' }}>
                    {meta.label}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#718096' }}>{meta.desc}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                  {!checking && svc.latency != null && (
                    <span style={{ fontSize: 12, color: '#718096', fontFamily: 'var(--font-mono, monospace)' }}>
                      {svc.latency}ms
                    </span>
                  )}
                  <StatusBadge status={checking ? 'checking' : svc.status} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Info box */}
        <div style={{ marginTop: 24, padding: '16px 20px', borderRadius: 12, background: '#e8effc', border: '1px solid #c3d3f7' }}>
          <p style={{ margin: 0, fontSize: 13, color: '#1550c8', lineHeight: 1.6 }}>
            <strong>Endpoint MCP:</strong>{' '}
            <code style={{ fontFamily: 'var(--font-mono, monospace)', background: 'rgba(21,80,200,0.1)', padding: '1px 6px', borderRadius: 4 }}>
              https://aliq.superasys.com.br/mcp
            </code>
            {' '}— consulte <Link href="/docs" style={{ color: '#1550c8', fontWeight: 600 }}>a documentação</Link> para conectar sua IA.
          </p>
        </div>

      </main>

      <footer style={{ borderTop: '1px solid var(--color-line)', padding: '20px 24px', textAlign: 'center', fontSize: 12, color: '#718096' }}>
        <span style={{ fontWeight: 700, fontFamily: 'var(--font-heading, sans-serif)', color: '#4a5568' }}>Aliq.</span>
        {' · '}
        <Link href="/docs"      style={{ color: '#1550c8', textDecoration: 'none' }}>Docs</Link>
        {' · '}
        <Link href="/changelog" style={{ color: '#1550c8', textDecoration: 'none' }}>Changelog</Link>
      </footer>
    </div>
  );
}
