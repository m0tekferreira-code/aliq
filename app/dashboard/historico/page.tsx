'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Trash2, Calculator } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';

interface HistoryItem {
  id: string; date: string; faturamento: number;
  deltaPercent: number; deltaAbsolute: number; regime: string;
}

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};

export default function HistoricoPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const load = () => {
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
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string) => {
    setHistory(prev => prev.filter(i => i.id !== id));
    await fetch(`/api/calculations/${id}`, { method: 'DELETE' }).catch(() => void 0);
  };

  const handleClear = async () => {
    setHistory([]);
    await fetch('/api/calculations', { method: 'DELETE' }).catch(() => void 0);
  };

  return (
    <div className="px-5 lg:px-8 py-6 max-w-3xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Histórico</h1>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            {history.length} simulaç{history.length !== 1 ? 'ões' : 'ão'} salva{history.length !== 1 ? 's' : ''}
          </p>
        </div>
        {history.length > 0 && (
          <button onClick={handleClear}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors hover:opacity-80"
            style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid #fecaca' }}>
            <Trash2 size={13} /> Limpar tudo
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
          style={{ background: 'white', border: '2px dashed var(--color-line)' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--color-cobalt-light)' }}>
            <Calculator size={24} style={{ color: 'var(--color-cobalt)' }} />
          </div>
          <p className="font-bold text-base mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Nenhuma simulação ainda</p>
          <p className="text-sm mb-5" style={{ color: 'var(--color-muted)' }}>Faça um cálculo e salve para ver aqui</p>
          <Link href="/dashboard/calculadora"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:brightness-105"
            style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
            Ir para calculadora
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden"
          style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          <div className="divide-y" style={{ borderColor: 'var(--color-line)' }}>
            {history.map((item, idx) => {
              const DeltaIcon = item.deltaPercent > 0 ? TrendingUp : item.deltaPercent < 0 ? TrendingDown : Minus;
              const deltaColor = item.deltaPercent > 0 ? 'var(--color-danger)' : item.deltaPercent < 0 ? 'var(--color-success)' : 'var(--color-muted)';
              const deltaBg = item.deltaPercent > 0 ? 'var(--color-danger-bg)' : item.deltaPercent < 0 ? 'var(--color-success-bg)' : 'var(--color-cobalt-light)';
              return (
                <div key={item.id} className="flex items-center gap-4 px-5 py-4 group">
                  {/* Rank */}
                  <span className="text-xs font-bold w-5 text-center flex-shrink-0" style={{ color: 'var(--color-subtle)', fontFamily: 'var(--font-mono, monospace)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>
                      {formatCurrency(item.faturamento)}
                      <span className="font-normal text-xs ml-2" style={{ color: 'var(--color-muted)' }}>/ ano</span>
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted)' }}>
                      {REGIME_LABELS[item.regime] ?? item.regime}
                      {' · '}
                      {new Date(item.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>

                  {/* Delta */}
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl flex-shrink-0"
                    style={{ background: deltaBg }}>
                    <DeltaIcon size={13} style={{ color: deltaColor }} />
                    <span className="text-sm font-black" style={{ fontFamily: 'var(--font-mono, monospace)', color: deltaColor }}>
                      {item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent.toFixed(1)}%
                    </span>
                  </div>

                  {/* Delete */}
                  <button onClick={() => handleDelete(item.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-all hover:bg-red-50"
                    style={{ color: 'var(--color-danger)' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs mt-5 text-center" style={{ color: 'var(--color-subtle)' }}>
        Simulações salvas na sua conta — disponíveis em qualquer dispositivo.
      </p>
    </div>
  );
}
