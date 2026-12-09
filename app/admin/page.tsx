'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [checking, setChecking] = useState(true);

  // redirect if already logged in
  useEffect(() => {
    fetch('/api/admin/me').then(r => {
      if (r.ok) router.replace('/admin/usuarios');
    }).finally(() => setChecking(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.push('/admin/usuarios');
      } else {
        const j = await res.json();
        setError(j.error ?? 'Senha incorreta');
      }
    } catch {
      setError('Erro de conexão');
    } finally {
      setLoading(false);
    }
  };

  if (checking) return null;

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #071d3f 0%, #0c2a5a 100%)',
      fontFamily: 'var(--font-body, sans-serif)', padding: '24px',
    }}>
      <div style={{
        width: '100%', maxWidth: 400, background: 'white',
        borderRadius: 20, padding: '36px 32px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        {/* Logo + badge */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 52, height: 52, borderRadius: 14, marginBottom: 12,
            background: 'linear-gradient(135deg, #1550c8 0%, #0f3270 100%)',
          }}>
            <ShieldCheck size={24} color="white" />
          </div>
          <div style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 22, letterSpacing: '-0.03em', color: '#071d3f' }}>
            Aliq<span style={{ color: '#f5a623' }}>.</span>
          </div>
          <div style={{ marginTop: 4, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#718096' }}>
            Painel Administrativo
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4a5568', marginBottom: 6 }}>
              Senha de acesso
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••••"
                autoFocus
                required
                style={{
                  width: '100%', boxSizing: 'border-box',
                  padding: '12px 44px 12px 14px', borderRadius: 10,
                  border: `2px solid ${error ? '#dc2626' : '#e2e8f0'}`,
                  fontSize: 15, outline: 'none',
                  background: '#f8fafc', color: '#0a1628',
                  fontFamily: 'var(--font-mono, monospace)',
                  letterSpacing: '0.08em',
                  transition: 'border-color 0.15s',
                }}
                onFocus={e => { if (!error) e.target.style.borderColor = '#1550c8'; }}
                onBlur={e =>  { if (!error) e.target.style.borderColor = '#e2e8f0'; }}
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#718096', display: 'flex' }}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {error && (
              <p style={{ margin: '6px 0 0', fontSize: 12, color: '#dc2626' }}>{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !password}
            style={{
              padding: '13px', borderRadius: 10, border: 'none', cursor: loading || !password ? 'not-allowed' : 'pointer',
              background: loading || !password ? '#94a3b8' : '#1550c8',
              color: 'white', fontSize: 14, fontWeight: 700,
              fontFamily: 'var(--font-heading, sans-serif)',
              transition: 'background 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {loading
              ? <><span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} /> Entrando…</>
              : 'Entrar'}
          </button>
        </form>

        <p style={{ marginTop: 20, textAlign: 'center', fontSize: 11, color: '#a0aec0' }}>
          Acesso restrito a administradores
        </p>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
