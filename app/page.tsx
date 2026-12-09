'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Calculator, FileCheck, Shield, Zap } from 'lucide-react';
import { formatCNPJ, isValidCNPJ, cleanCNPJ } from '@/lib/utils';
import { fetchCNPJ, getDisplayName, inferRegime, type CNPJData } from '@/lib/cnpj';

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};

export default function LandingPage() {
  const [cnpj, setCnpj] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [company, setCompany] = useState<CNPJData | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCnpj(formatCNPJ(e.target.value)); setError(''); setCompany(null);
  };

  const handleLookup = async () => {
    const d = cleanCNPJ(cnpj);
    if (!isValidCNPJ(d)) { setError('CNPJ inválido. Verifique e tente novamente.'); return; }
    setLoading(true); setError('');
    try { setCompany(await fetchCNPJ(d)); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Erro ao consultar CNPJ'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-dvh" style={{ fontFamily: 'var(--font-body, sans-serif)' }}>

      {/* Nav */}
      <nav
        className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 lg:px-10 py-4"
        style={{ background: 'rgba(7,29,63,0.93)', backdropFilter: 'blur(14px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <span className="text-xl font-extrabold text-white" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
          Aliq<span style={{ color: 'var(--color-gold)' }}>.</span>
        </span>
        <div className="flex items-center gap-2">
          <Link href="/entrar" className="text-sm px-3 py-2 rounded-lg transition-colors" style={{ color: 'rgba(255,255,255,0.6)' }}>Entrar</Link>
          <Link href="/cadastro" className="text-sm font-semibold px-4 py-2 rounded-lg transition-all hover:brightness-110 active:scale-95"
            style={{ background: 'var(--color-gold)', color: 'var(--color-midnight)', fontFamily: 'var(--font-heading, sans-serif)' }}>
            Começar grátis
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="min-h-dvh flex items-center pt-16"
        style={{ background: 'linear-gradient(140deg, #071d3f 0%, #0d2b66 60%, #133580 100%)' }}>
        <div className="w-full max-w-7xl mx-auto px-6 lg:px-10 py-20 grid lg:grid-cols-2 gap-12 items-center">

          {/* Headline */}
          <div className="animate-fade-up order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-6"
              style={{ background: 'rgba(245,166,35,0.12)', color: 'var(--color-gold)', border: '1px solid rgba(245,166,35,0.25)' }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--color-gold)' }} />
              Portaria Cotec 342 · Dados oficiais da Receita Federal
            </div>
            <h1 className="text-4xl lg:text-[3.4rem] font-extrabold text-white leading-[1.1] mb-5"
              style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
              Sua carga tributária muda.
              <br /><span style={{ color: 'var(--color-gold)' }}>Quanto, já sabe?</span>
            </h1>
            <p className="text-lg leading-relaxed mb-8" style={{ color: 'rgba(255,255,255,0.65)', maxWidth: 440 }}>
              Calcule o impacto da Reforma Tributária 2027 — CBS, IBS e Imposto Seletivo —
              com as fórmulas dos repositórios oficiais da Receita Federal.
            </p>
            <div className="flex flex-wrap gap-5 text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              {['3 repositórios MIT', 'Simples, Presumido e Real', 'Gratuito para contadores'].map(t => (
                <span key={t} className="flex items-center gap-1.5">
                  <Shield size={12} style={{ color: 'var(--color-gold)' }} />{t}
                </span>
              ))}
            </div>
          </div>

          {/* Demo Card */}
          <div className="flex justify-center lg:justify-end order-1 lg:order-2 animate-fade-up" style={{ animationDelay: '0.12s' }}>
            <div className="w-full rounded-2xl p-6 lg:p-8" style={{
              background: 'rgba(255,255,255,0.98)', maxWidth: 420,
              boxShadow: '0 0 80px rgba(21,80,200,0.22), 0 28px 56px rgba(7,29,63,0.45)',
            }}>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-cobalt-light)' }}>
                  <Building2 size={17} style={{ color: 'var(--color-cobalt)' }} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>
                    Consulte sua empresa
                  </p>
                  <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Preenche tudo automaticamente</p>
                </div>
              </div>

              {!company ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>CNPJ</label>
                    <input type="text" inputMode="numeric" value={cnpj} onChange={handleChange}
                      onKeyDown={e => e.key === 'Enter' && handleLookup()}
                      placeholder="00.000.000/0001-00" maxLength={18}
                      className="w-full px-4 py-3 rounded-xl text-base border-2 transition-colors outline-none"
                      style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.03em',
                        borderColor: error ? 'var(--color-danger)' : 'var(--color-line)',
                        background: 'var(--color-surface-raised)' }} />
                    {error && <p className="text-xs mt-1.5" style={{ color: 'var(--color-danger)' }}>{error}</p>}
                  </div>
                  <button onClick={handleLookup} disabled={loading || cleanCNPJ(cnpj).length !== 14}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-105 active:scale-[0.98]"
                    style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
                    {loading
                      ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Consultando...</>
                      : <>Consultar empresa <ArrowRight size={16} /></>}
                  </button>
                  <p className="text-xs text-center" style={{ color: 'var(--color-subtle)' }}>
                    Dados públicos · Sem cadastro necessário aqui
                  </p>
                </div>
              ) : (
                <div className="space-y-4 animate-fade-up">
                  <div className="p-4 rounded-xl" style={{ background: 'var(--color-success-bg)', border: '1px solid #bbf7d0' }}>
                    <div className="flex items-start gap-3">
                      <FileCheck size={18} style={{ color: 'var(--color-success)', flexShrink: 0, marginTop: 1 }} />
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>
                          {getDisplayName(company)}
                        </p>
                        <p className="text-xs mt-0.5 line-clamp-1" style={{ color: 'var(--color-muted)' }}>
                          {company.cnae_fiscal_descricao}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Regime', value: REGIME_LABELS[inferRegime(company)] },
                      { label: 'Estado', value: `${company.municipio} · ${company.uf}` },
                    ].map(({ label, value }) => (
                      <div key={label} className="p-3 rounded-lg" style={{ background: 'var(--color-cobalt-light)' }}>
                        <p className="text-xs" style={{ color: 'var(--color-muted)' }}>{label}</p>
                        <p className="font-semibold text-xs mt-0.5 truncate" style={{ color: 'var(--color-cobalt)' }}>{value}</p>
                      </div>
                    ))}
                  </div>
                  <Link href={`/cadastro?cnpj=${cleanCNPJ(cnpj)}`}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all hover:brightness-105 active:scale-[0.98]"
                    style={{ background: 'var(--color-gold)', color: 'var(--color-midnight)', fontFamily: 'var(--font-heading, sans-serif)' }}>
                    Calcular impacto da reforma <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div style={{ background: '#051629', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center lg:text-left">
          {[{ n: '3', l: 'Repositórios oficiais MIT' }, { n: '2027', l: 'Início da transição' },
            { n: '8,8%', l: 'Alíquota CBS (referência)' }, { n: '17,7%', l: 'Alíquota IBS (referência)' }].map(({ n, l }) => (
            <div key={l}>
              <p className="text-2xl lg:text-3xl font-black text-white" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>{n}</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.35)' }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <section className="py-20 lg:py-28" style={{ background: 'var(--color-page)' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="max-w-xl mx-auto text-center mb-14">
            <h2 className="text-3xl lg:text-4xl font-extrabold mb-3" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
              Tudo para planejar 2027
            </h2>
            <p style={{ color: 'var(--color-muted)' }}>De quem emite nota a quem fecha balanço.</p>
          </div>
          <div className="grid lg:grid-cols-3 gap-5">
            {[
              { Icon: Zap, ic: 'var(--color-cobalt)', ib: 'var(--color-cobalt-light)', title: 'Cadastro em 1 CNPJ', desc: 'Digite o CNPJ e o sistema preenche regime tributário, estado e atividade. Sem formulários longos.' },
              { Icon: Calculator, ic: 'var(--color-gold)', ib: 'var(--color-gold-light)', title: 'CBS, IBS e IS calculados', desc: 'Fórmulas dos repositórios MIT da Receita Federal. Comparativo entre hoje, 2027 e reforma plena 2033.' },
              { Icon: FileCheck, ic: 'var(--color-success)', ib: 'var(--color-success-bg)', title: 'Relatório para o contador', desc: 'Exporte o cálculo com memória detalhada, pronto para apresentar na reunião de planejamento.' },
            ].map(({ Icon, ic, ib, title, desc }) => (
              <div key={title} className="p-7 rounded-2xl transition-all duration-200 hover:-translate-y-1"
                style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 2px 8px rgba(7,29,63,0.06)' }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5" style={{ background: ib }}>
                  <Icon size={20} style={{ color: ic }} />
                </div>
                <h3 className="font-bold text-lg mb-2" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--color-muted)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 lg:py-28" style={{ background: 'var(--color-midnight)' }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="max-w-xl mx-auto text-center mb-14">
            <h2 className="text-3xl lg:text-4xl font-extrabold text-white mb-3" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
              Pronto em 3 passos
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.5)' }}>Menos de 2 minutos do CNPJ ao relatório.</p>
          </div>
          <div className="grid lg:grid-cols-3 gap-10">
            {[
              { n: '01', title: 'Digite o CNPJ', desc: 'O sistema consulta a Receita Federal e preenche todos os dados da empresa automaticamente.' },
              { n: '02', title: 'Informe o faturamento', desc: 'Faturamento anual, tipo de operação (mercadorias, serviços ou misto) e estado.' },
              { n: '03', title: 'Veja o impacto', desc: 'Comparativo detalhado: carga atual × 2027 × reforma plena 2033. Delta em R$ e percentual.' },
            ].map(({ n, title, desc }) => (
              <div key={n}>
                <div className="text-5xl font-black mb-4" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-gold)' }}>{n}</div>
                <h3 className="font-bold text-lg text-white mb-2" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20" style={{ background: 'var(--color-cobalt)' }}>
        <div className="max-w-2xl mx-auto px-6 text-center">
          <h2 className="text-3xl lg:text-4xl font-extrabold text-white mb-4" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
            Pronto para saber o impacto?
          </h2>
          <p className="mb-8" style={{ color: 'rgba(255,255,255,0.7)' }}>Gratuito para empresas e contadores.</p>
          <Link href="/cadastro"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-base transition-all hover:scale-105 active:scale-100"
            style={{ background: 'var(--color-gold)', color: 'var(--color-midnight)', fontFamily: 'var(--font-heading, sans-serif)' }}>
            Calcular agora — é grátis <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-5 px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-3 text-xs"
        style={{ background: '#030f21', color: 'rgba(255,255,255,0.3)' }}>
        <span>
          <span className="font-bold" style={{ color: 'rgba(255,255,255,0.5)', fontFamily: 'var(--font-heading, sans-serif)' }}>Aliq</span>
          {' '}— Calculadora não oficial. Baseada nos repositórios públicos da Receita Federal (licença MIT).
        </span>
        <div className="flex items-center gap-4">
          <Link href="/docs"      style={{ color: 'rgba(255,255,255,0.45)', textDecoration: 'none' }} className="hover:text-white transition-colors">Docs</Link>
          <Link href="/status"    style={{ color: 'rgba(255,255,255,0.45)', textDecoration: 'none' }} className="hover:text-white transition-colors">Status</Link>
          <Link href="/changelog" style={{ color: 'rgba(255,255,255,0.45)', textDecoration: 'none' }} className="hover:text-white transition-colors">Changelog</Link>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>·</span>
          <span>Portaria Cotec 342</span>
        </div>
      </footer>
    </div>
  );
}
