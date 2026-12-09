'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Building2, Check, Eye, EyeOff, ChevronLeft } from 'lucide-react';
import { formatCNPJ, isValidCNPJ, cleanCNPJ } from '@/lib/utils';
import { fetchCNPJ, getDisplayName, inferRegime, type CNPJData } from '@/lib/cnpj';

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};

function CadastroForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<1 | 2>(1);
  const [cnpj, setCnpj] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [company, setCompany] = useState<CNPJData | null>(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  useEffect(() => {
    const c = params.get('cnpj');
    if (c && c.length === 14) {
      setCnpj(formatCNPJ(c));
      (async () => {
        setLoading(true);
        try { const d = await fetchCNPJ(c); setCompany(d); setStep(2); }
        catch { /* user will retry */ }
        finally { setLoading(false); }
      })();
    }
  }, [params]);

  const handleCNPJLookup = async () => {
    const d = cleanCNPJ(cnpj);
    if (!isValidCNPJ(d)) { setError('CNPJ inválido.'); return; }
    setLoading(true); setError('');
    try { setCompany(await fetchCNPJ(d)); setStep(2); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erro ao consultar CNPJ'); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    if (senha.length < 6) { setError('A senha deve ter pelo menos 6 caracteres.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cnpj: cleanCNPJ(cnpj),
          nome: nome || getDisplayName(company),
          email,
          senha,
          regime: inferRegime(company),
          uf: company.uf,
          municipio: company.municipio,
          cnae: company.cnae_fiscal_descricao,
          razao_social: company.razao_social,
          nome_fantasia: company.nome_fantasia,
        }),
      });
      if (res.ok) {
        // session cookie set by the server — go straight to the dashboard
        router.push('/dashboard');
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? 'Erro ao criar conta.');
        setLoading(false);
      }
    } catch {
      setError('Falha de conexão. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--color-page, #eef2f9)', fontFamily: 'var(--font-body, sans-serif)' }}>

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-line)' }}>
        <Link href="/" className="flex items-center gap-2 text-sm transition-colors hover:opacity-70" style={{ color: 'var(--color-muted)' }}>
          <ChevronLeft size={16} /> Voltar
        </Link>
        <span className="text-lg font-extrabold" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-midnight)' }}>
          Aliq<span style={{ color: 'var(--color-gold)' }}>.</span>
        </span>
        <Link href="/entrar" className="text-sm" style={{ color: 'var(--color-cobalt)' }}>Já tenho conta</Link>
      </div>

      {/* Steps indicator */}
      <div className="flex items-center justify-center gap-3 py-5">
        {[{ n: 1, l: 'Empresa' }, { n: 2, l: 'Conta' }].map(({ n, l }) => (
          <div key={n} className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all"
              style={{
                background: step >= n ? 'var(--color-cobalt)' : 'var(--color-line)',
                color: step >= n ? 'white' : 'var(--color-muted)',
              }}>
              {step > n ? <Check size={13} /> : n}
            </div>
            <span className="text-xs font-medium hidden sm:block" style={{ color: step >= n ? 'var(--color-cobalt)' : 'var(--color-muted)' }}>{l}</span>
            {n < 2 && <div className="w-10 h-px" style={{ background: step > n ? 'var(--color-cobalt)' : 'var(--color-line)' }} />}
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="flex-1 flex items-start justify-center px-4 py-4">
        <div className="w-full max-w-md rounded-2xl p-6 lg:p-8"
          style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 4px 20px rgba(7,29,63,0.08)' }}>

          {/* Step 1 */}
          {step === 1 && (
            <div className="animate-fade-up">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-cobalt-light)' }}>
                  <Building2 size={18} style={{ color: 'var(--color-cobalt)' }} />
                </div>
                <div>
                  <h1 className="font-bold text-base" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Informe o CNPJ</h1>
                  <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Preencheremos os dados automaticamente</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>CNPJ da empresa</label>
                  <input type="text" inputMode="numeric" value={cnpj} onChange={e => { setCnpj(formatCNPJ(e.target.value)); setError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleCNPJLookup()}
                    placeholder="00.000.000/0001-00" maxLength={18}
                    className="w-full px-4 py-3 rounded-xl text-base border-2 transition-colors outline-none"
                    style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.03em',
                      borderColor: error ? 'var(--color-danger)' : 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
                  {error && <p className="text-xs mt-1.5" style={{ color: 'var(--color-danger)' }}>{error}</p>}
                </div>
                <button onClick={handleCNPJLookup} disabled={loading || cleanCNPJ(cnpj).length !== 14}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-105 active:scale-[0.98]"
                  style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
                  {loading
                    ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Consultando...</>
                    : <>Buscar empresa <ArrowRight size={16} /></>}
                </button>
              </div>
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && company && (
            <form onSubmit={handleRegister} className="animate-fade-up space-y-4">
              <div>
                <h1 className="font-bold text-base mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Crie sua conta</h1>
                <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Empresa detectada automaticamente</p>
              </div>

              {/* Company badge */}
              <div className="p-3 rounded-xl flex items-center gap-3" style={{ background: 'var(--color-cobalt-light)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-cobalt)' }}>
                  <Building2 size={15} className="text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-cobalt)' }}>
                    {getDisplayName(company)}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                    {REGIME_LABELS[inferRegime(company)]} · {company.uf}
                  </p>
                </div>
                <button type="button" onClick={() => { setStep(1); setCompany(null); }}
                  className="text-xs flex-shrink-0 hover:underline" style={{ color: 'var(--color-cobalt)' }}>
                  Trocar
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Seu nome</label>
                <input type="text" value={nome} onChange={e => setNome(e.target.value)} required
                  placeholder="Como prefere ser chamado" autoFocus
                  className="w-full px-4 py-3 rounded-xl text-sm border-2 transition-colors outline-none"
                  style={{ borderColor: 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>E-mail profissional</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  placeholder="voce@empresa.com.br"
                  className="w-full px-4 py-3 rounded-xl text-sm border-2 transition-colors outline-none"
                  style={{ borderColor: 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Senha</label>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} value={senha} onChange={e => { setSenha(e.target.value); setError(''); }} required
                    placeholder="Mínimo 6 caracteres" minLength={6}
                    className="w-full px-4 py-3 pr-11 rounded-xl text-sm border-2 transition-colors outline-none"
                    style={{ borderColor: error ? 'var(--color-danger)' : 'var(--color-line)', background: 'var(--color-surface-raised)' }} />
                  <button type="button" onClick={() => setShowPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded" style={{ color: 'var(--color-muted)' }}>
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {error && <p className="text-xs mt-1.5" style={{ color: 'var(--color-danger)' }}>{error}</p>}
              </div>

              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
                {loading
                  ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Criando conta...</>
                  : <>Criar conta e calcular <ArrowRight size={16} /></>}
              </button>

              <p className="text-xs text-center" style={{ color: 'var(--color-subtle)' }}>
                Ao criar a conta, você concorda com os{' '}
                <span className="underline cursor-pointer" style={{ color: 'var(--color-cobalt)' }}>termos de uso</span>.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense>
      <CadastroForm />
    </Suspense>
  );
}
