'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calculator, TrendingDown, TrendingUp, Minus, FileText, Clock } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface User { nome: string; razao_social: string | null; regime: string | null; uf: string | null; municipio: string | null; cnae: string | null; cnpj: string; }
interface HistoryItem { id: string; date: string; faturamento: number; deltaPercent: number; deltaAbsolute: number; regime: string; }

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetch('/api/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.user) setUser(d.user); })
      .catch(() => void 0);

    fetch('/api/calculations')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d?.calculations) {
          setHistory(d.calculations.map((c: Record<string, unknown>) => ({
            id: String(c.id),
            date: String(c.created_at),
            faturamento: Number(c.faturamento),
            deltaPercent: Number(c.delta_percent),
            deltaAbsolute: Number(c.delta_absolute),
            regime: String(c.regime),
          })));
        }
      })
      .catch(() => void 0);
  }, []);

  const lastCalc = history[0];
  const delta = lastCalc?.deltaPercent ?? null;

  return (
    <div className="px-5 lg:px-8 py-6 max-w-5xl mx-auto">

      {/* Welcome */}
      <div className="mb-6">
        <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-muted)' }}>Bom dia,</p>
        <h1 className="text-2xl font-extrabold" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>
          {user?.nome ?? '—'}
        </h1>
        {user && (
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
            {user.razao_social} · {REGIME_LABELS[user.regime ?? ''] ?? user.regime} · {user.uf}
          </p>
        )}
      </div>

      {/* Hero CTA if no calculation yet */}
      {history.length === 0 && (
        <div className="rounded-2xl p-6 lg:p-8 mb-6 flex flex-col lg:flex-row items-start lg:items-center gap-4 justify-between"
          style={{ background: 'linear-gradient(130deg, var(--color-cobalt) 0%, #1a3fa0 100%)', boxShadow: '0 8px 24px rgba(21,80,200,0.25)' }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'rgba(255,255,255,0.6)' }}>Pronto para começar</p>
            <h2 className="text-xl font-extrabold text-white mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
              Faça seu primeiro cálculo
            </h2>
            <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
              Descubra como a Reforma Tributária impacta o seu negócio.
            </p>
          </div>
          <Link href="/dashboard/calculadora"
            className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold flex-shrink-0 transition-all hover:scale-105 active:scale-100"
            style={{ background: 'var(--color-gold)', color: 'var(--color-midnight)', fontFamily: 'var(--font-heading, sans-serif)' }}>
            Calcular agora <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          {
            label: 'Regime atual',
            value: user?.regime ? (REGIME_LABELS[user.regime] ?? user.regime) : '—',
            sub: user?.uf ?? '',
            color: 'var(--color-cobalt)',
            bg: 'var(--color-cobalt-light)',
          },
          {
            label: 'Último cálculo',
            value: lastCalc ? formatCurrency(lastCalc.faturamento) : '—',
            sub: lastCalc ? new Date(lastCalc.date).toLocaleDateString('pt-BR') : 'Nenhum ainda',
            color: 'var(--color-ink)',
            bg: 'white',
          },
          {
            label: 'Impacto estimado',
            value: delta !== null ? `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%` : '—',
            sub: delta !== null ? (delta > 0 ? 'carga aumenta' : delta < 0 ? 'carga diminui' : 'neutro') : 'Faça um cálculo',
            color: delta === null ? 'var(--color-muted)' : delta > 0 ? 'var(--color-danger)' : delta < 0 ? 'var(--color-success)' : 'var(--color-muted)',
            bg: delta === null ? 'white' : delta > 0 ? 'var(--color-danger-bg)' : delta < 0 ? 'var(--color-success-bg)' : 'white',
          },
          {
            label: 'Simulações',
            value: history.length.toString(),
            sub: history.length === 1 ? 'cálculo salvo' : 'cálculos salvos',
            color: 'var(--color-ink)',
            bg: 'white',
          },
        ].map(({ label, value, sub, color, bg }) => (
          <div key={label} className="rounded-2xl p-4"
            style={{ background: bg, border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
            <p className="text-xs mb-2" style={{ color: 'var(--color-muted)' }}>{label}</p>
            <p className="text-lg font-extrabold leading-tight" style={{ fontFamily: 'var(--font-heading, sans-serif)', color }}>{value}</p>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-subtle)' }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid lg:grid-cols-2 gap-3 mb-6">
        <Link href="/dashboard/calculadora"
          className="flex items-center gap-4 p-4 rounded-2xl transition-all hover:-translate-y-0.5"
          style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-cobalt-light)' }}>
            <Calculator size={20} style={{ color: 'var(--color-cobalt)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>Nova simulação</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>CBS, IBS e Imposto Seletivo</p>
          </div>
          <ArrowRight size={16} style={{ color: 'var(--color-muted)', flexShrink: 0 }} />
        </Link>

        <Link href="/dashboard/historico"
          className="flex items-center gap-4 p-4 rounded-2xl transition-all hover:-translate-y-0.5"
          style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--color-gold-light)' }}>
            <FileText size={20} style={{ color: 'var(--color-gold-hover, #e09418)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>Ver histórico</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>
              {history.length > 0 ? `${history.length} simulaç${history.length === 1 ? 'ão' : 'ões'} salvas` : 'Nenhuma simulação ainda'}
            </p>
          </div>
          <ArrowRight size={16} style={{ color: 'var(--color-muted)', flexShrink: 0 }} />
        </Link>
      </div>

      {/* Recent history preview */}
      {history.length > 0 && (
        <div className="rounded-2xl overflow-hidden" style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--color-line)' }}>
            <div className="flex items-center gap-2">
              <Clock size={15} style={{ color: 'var(--color-muted)' }} />
              <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Recentes</span>
            </div>
            <Link href="/dashboard/historico" className="text-xs font-medium hover:underline" style={{ color: 'var(--color-cobalt)' }}>Ver todos</Link>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--color-line)' }}>
            {history.slice(0, 3).map((item) => {
              const DeltaIcon = item.deltaPercent > 0 ? TrendingUp : item.deltaPercent < 0 ? TrendingDown : Minus;
              const deltaColor = item.deltaPercent > 0 ? 'var(--color-danger)' : item.deltaPercent < 0 ? 'var(--color-success)' : 'var(--color-muted)';
              return (
                <div key={item.id} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-heading, sans-serif)' }}>
                      {formatCurrency(item.faturamento)}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>
                      {REGIME_LABELS[item.regime]} · {new Date(item.date).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5" style={{ color: deltaColor }}>
                    <DeltaIcon size={14} />
                    <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-mono, monospace)' }}>
                      {item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <p className="text-xs mt-6 text-center" style={{ color: 'var(--color-subtle)' }}>
        Cálculos baseados nas fórmulas dos repositórios MIT da Receita Federal (Portaria Cotec 342).
        Consulte seu contador antes de tomar decisões.
      </p>
    </div>
  );
}
