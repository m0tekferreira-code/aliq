'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Eye, EyeOff, ChevronLeft } from 'lucide-react';

export default function EntrarPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
      });
      if (res.ok) {
        router.push('/dashboard');
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? 'E-mail ou senha incorretos.');
        setLoading(false);
      }
    } catch {
      setError('Falha de conexão. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--color-page, #eef2f9)', fontFamily: 'var(--font-body, sans-serif)' }}>

      <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-line)' }}>
        <Link href="/" className="flex items-center gap-2 text-sm transition-opacity hover:opacity-70" style={{ color: 'var(--color-muted)' }}>
          <ChevronLeft size={16} /> Voltar
        </Link>
        <span className="text-lg font-extrabold" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-midnight)' }}>
          Aliq<span style={{ color: 'var(--color-gold)' }}>.</span>
        </span>
        <Link href="/cadastro" className="text-sm font-medium" style={{ color: 'var(--color-cobalt)' }}>Criar conta</Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-extrabold mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Bem-vindo de volta</h1>
            <p className="text-sm" style={{ color: 'var(--color-muted)' }}>Entre para continuar seus cálculos</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4"
            style={{ background: 'white', border: '1px solid var(--color-line)', borderRadius: 20, padding: '1.75rem', boxShadow: '0 4px 20px rgba(7,29,63,0.08)' }}>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>E-mail</label>
              <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }} required autoFocus
                placeholder="voce@empresa.com.br"
                className="w-full px-4 py-3 rounded-xl text-sm border-2 transition-colors outline-none"
                style={{ borderColor: error ? 'var(--color-danger)' : 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--color-muted)' }}>Senha</label>
              </div>
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} value={senha} onChange={e => setSenha(e.target.value)} required
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-11 rounded-xl text-sm border-2 transition-colors outline-none"
                  style={{ borderColor: error ? 'var(--color-danger)' : 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded" style={{ color: 'var(--color-muted)' }}>
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="px-4 py-2.5 rounded-xl text-xs" style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid #fecaca' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
              {loading
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Entrando...</>
                : <>Entrar <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="text-xs text-center mt-5" style={{ color: 'var(--color-muted)' }}>
            Não tem conta?{' '}
            <Link href="/cadastro" className="font-semibold hover:underline" style={{ color: 'var(--color-cobalt)' }}>
              Cadastre-se grátis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
