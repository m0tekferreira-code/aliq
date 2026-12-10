'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, Info, Save, ChevronDown, CalendarDays } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { calculate, ESTADOS, type CalculatorInput, type CalculatorResult, type Regime, type Anexo } from '@/lib/calculators';

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};
const ANEXO_LABELS: Record<string, string> = {
  I: 'Anexo I – Comércio', II: 'Anexo II – Indústria',
  III: 'Anexo III – Serviços', IV: 'Anexo IV – Serviços (construção)',
  V: 'Anexo V – Serviços profissionais',
};

export default function CalculadoraPage() {
  const [faturamento, setFaturamento] = useState('');
  const [regime, setRegime] = useState<Regime>('lucro_presumido');
  const [operationType, setOperationType] = useState<'mercadorias' | 'servicos' | 'misto'>('mercadorias');
  const [estado, setEstado] = useState('SP');
  const [anexo, setAnexo] = useState<Anexo>('I');
  const [mixRatio, setMixRatio] = useState(50);
  const [result, setResult] = useState<CalculatorResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d?.user?.regime) setRegime(d.user.regime);
        if (d?.user?.uf) setEstado(d.user.uf);
      })
      .catch(() => void 0);
  }, []);

  const faturamentoNum = parseFloat(faturamento.replace(/\./g, '').replace(',', '.')) || 0;

  const handleCalc = () => {
    if (faturamentoNum <= 0) return;
    const input: CalculatorInput = {
      faturamento: faturamentoNum,
      regime, operationType, estado, anexo,
      mixRatio: mixRatio / 100,
    };
    setResult(calculate(input));
    setSaved(false);
  };

  const handleSave = async () => {
    if (!result || saving) return;
    setSaving(true);
    try {
      const res = await fetch('/api/calculations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faturamento: result.faturamento,
          regime,
          deltaPercent: result.deltaPercent,
          deltaAbsolute: result.deltaAbsolute,
          input: { operationType, estado, anexo, mixRatio: mixRatio / 100 },
        }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const formatInput = (val: string) => {
    const digits = val.replace(/\D/g, '');
    if (!digits) return '';
    const num = parseInt(digits, 10) / 100;
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  };

  const delta = result?.deltaPercent ?? 0;
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const deltaColor = delta > 0 ? 'var(--color-danger)' : delta < 0 ? 'var(--color-success)' : 'var(--color-muted)';
  const deltaBg = delta > 0 ? 'var(--color-danger-bg)' : delta < 0 ? 'var(--color-success-bg)' : 'var(--color-cobalt-light)';

  // Month-by-month: Brazilian taxes are paid monthly. These notes explain the
  // due dates per scenario (regime-aware for "hoje").
  const isSimplesLike = regime === 'simples' || regime === 'mei';
  const vencimentoHoje = isSimplesLike
    ? 'Guia única (DAS) — vence todo dia 20 do mês seguinte.'
    : 'PIS/COFINS vencem dia 25; ICMS conforme o seu estado (em geral entre os dias 10 e 20); ISS conforme o seu município (em geral dia 10) — sempre no mês seguinte.';

  return (
    <div className="px-5 lg:px-8 py-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Calculadora</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
          Simule o impacto da Reforma Tributária 2027 no seu negócio
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-5">

        {/* ── Form ──────────────────────────────────────────────────────────── */}
        <div className="rounded-2xl p-5 lg:p-6 space-y-5"
          style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
          <h2 className="font-bold text-base" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Dados da empresa</h2>

          {/* Faturamento */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>
              Faturamento bruto anual (R$)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium" style={{ color: 'var(--color-muted)' }}>R$</span>
              <input
                type="text" inputMode="numeric"
                value={faturamento}
                onChange={e => setFaturamento(formatInput(e.target.value))}
                placeholder="0,00"
                className="w-full pl-10 pr-4 py-3 rounded-xl text-base border-2 transition-colors outline-none"
                style={{ fontFamily: 'var(--font-mono, monospace)', borderColor: 'var(--color-line)', background: 'var(--color-surface-raised)' }}
              />
            </div>
          </div>

          {/* Regime */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Regime tributário</label>
            <div className="grid grid-cols-2 gap-2">
              {(['lucro_presumido', 'lucro_real', 'simples', 'mei'] as Regime[]).map(r => (
                <button key={r} onClick={() => setRegime(r)}
                  className="py-2.5 px-3 rounded-xl text-xs font-medium transition-all text-left"
                  style={{
                    background: regime === r ? 'var(--color-cobalt)' : 'var(--color-surface-raised)',
                    color: regime === r ? 'white' : 'var(--color-muted)',
                    border: `2px solid ${regime === r ? 'var(--color-cobalt)' : 'var(--color-line)'}`,
                    fontFamily: regime === r ? 'var(--font-heading, sans-serif)' : 'inherit',
                  }}>
                  {REGIME_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          {/* Anexo (Simples only) */}
          {regime === 'simples' && (
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Anexo do Simples Nacional</label>
              <div className="relative">
                <select value={anexo} onChange={e => setAnexo(e.target.value as Anexo)}
                  className="w-full px-4 py-3 pr-10 rounded-xl text-sm border-2 appearance-none outline-none transition-colors"
                  style={{ borderColor: 'var(--color-line)', background: 'var(--color-surface-raised)' }}>
                  {Object.entries(ANEXO_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--color-muted)' }} />
              </div>
            </div>
          )}

          {/* Tipo de operação */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Tipo de operação</label>
            <div className="flex rounded-xl overflow-hidden" style={{ border: '2px solid var(--color-line)' }}>
              {([
                { v: 'mercadorias', l: 'Mercadorias' },
                { v: 'servicos', l: 'Serviços' },
                { v: 'misto', l: 'Misto' },
              ] as const).map(({ v, l }) => (
                <button key={v} onClick={() => setOperationType(v)}
                  className="flex-1 py-2.5 text-xs font-medium transition-all"
                  style={{
                    background: operationType === v ? 'var(--color-cobalt)' : 'transparent',
                    color: operationType === v ? 'white' : 'var(--color-muted)',
                    fontFamily: operationType === v ? 'var(--font-heading, sans-serif)' : 'inherit',
                  }}>
                  {l}
                </button>
              ))}
            </div>
            {operationType === 'misto' && (
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--color-muted)' }}>
                  <span>Mercadorias: {mixRatio}%</span>
                  <span>Serviços: {100 - mixRatio}%</span>
                </div>
                <input type="range" min={0} max={100} step={5} value={mixRatio}
                  onChange={e => setMixRatio(Number(e.target.value))}
                  className="w-full h-2 rounded-full appearance-none outline-none cursor-pointer"
                  style={{ accentColor: 'var(--color-cobalt)' }} />
              </div>
            )}
          </div>

          {/* Estado */}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted)' }}>Estado (UF)</label>
            <div className="relative">
              <select value={estado} onChange={e => setEstado(e.target.value)}
                className="w-full px-4 py-3 pr-10 rounded-xl text-sm border-2 appearance-none outline-none transition-colors"
                style={{ borderColor: 'var(--color-line)', background: 'var(--color-surface-raised)' }}>
                {ESTADOS.map(({ uf, nome }) => (
                  <option key={uf} value={uf}>{uf} – {nome}</option>
                ))}
              </select>
              <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--color-muted)' }} />
            </div>
          </div>

          <button onClick={handleCalc} disabled={faturamentoNum <= 0}
            className="w-full py-3.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-105 active:scale-[0.98]"
            style={{ background: 'var(--color-cobalt)', color: 'white', fontFamily: 'var(--font-heading, sans-serif)' }}>
            Calcular impacto
          </button>
        </div>

        {/* ── Results ───────────────────────────────────────────────────────── */}
        <div className="space-y-4">
          {!result ? (
            <div className="rounded-2xl p-8 flex flex-col items-center justify-center text-center min-h-64"
              style={{ background: 'white', border: '2px dashed var(--color-line)' }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--color-cobalt-light)' }}>
                <TrendingUp size={24} style={{ color: 'var(--color-cobalt)' }} />
              </div>
              <p className="font-bold text-base mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: 'var(--color-ink)' }}>
                Preencha os dados ao lado
              </p>
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
                O resultado do cálculo aparece aqui
              </p>
            </div>
          ) : (
            <>
              {/* Delta banner */}
              <div className="rounded-2xl p-5 flex items-center justify-between gap-4" style={{ background: deltaBg, border: `1px solid ${delta > 0 ? '#fecaca' : delta < 0 ? '#bbf7d0' : 'var(--color-line)'}` }}>
                <div>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-muted)' }}>
                    Impacto estimado em 2033 (reforma plena)
                  </p>
                  <p className="text-3xl font-black" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: deltaColor }}>
                    {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
                  </p>
                  <p className="text-sm mt-0.5 font-semibold" style={{ color: deltaColor }}>
                    {delta > 0 ? '+' : ''}{formatCurrency(result.deltaAbsolute)} / ano
                    <span className="font-normal"> · {delta > 0 ? '+' : ''}{formatCurrency(result.deltaAbsolute / 12)} / mês</span>
                  </p>
                </div>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: 'white' }}>
                  <DeltaIcon size={26} style={{ color: deltaColor }} />
                </div>
              </div>

              {/* Comparison cards */}
              {[
                { label: 'Hoje', item: result.current, accent: 'var(--color-muted)' },
                { label: 'Transição 2027', item: result.transition2027, accent: 'var(--color-gold-hover, #e09418)' },
                { label: 'Reforma plena 2033', item: result.reform2033, accent: 'var(--color-cobalt)' },
              ].map(({ label, item, accent }) => (
                <div key={label} className="rounded-2xl overflow-hidden"
                  style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
                  <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid var(--color-line)' }}>
                    <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading, sans-serif)', color: accent }}>{label}</span>
                    <div style={{ textAlign: 'right' }}>
                      <div className="text-sm font-black" style={{ fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-ink)' }}>
                        {formatCurrency(item.total)}<span className="font-normal text-xs" style={{ color: 'var(--color-muted)' }}> /ano</span>
                      </div>
                      <div className="text-xs font-bold" style={{ fontFamily: 'var(--font-mono, monospace)', color: accent }}>
                        {formatCurrency(item.total / 12)}<span className="font-normal" style={{ color: 'var(--color-muted)' }}> /mês</span>
                      </div>
                    </div>
                  </div>
                  <div className="px-5 py-3 grid grid-cols-2 gap-x-6 gap-y-2">
                    {[
                      { l: 'PIS + COFINS', v: item.pis_cofins },
                      { l: 'ICMS + ISS', v: item.icms_iss },
                      { l: 'CBS', v: item.cbs },
                      { l: 'IBS', v: item.ibs },
                    ].filter(r => r.v > 0).map(({ l, v }) => (
                      <div key={l} className="flex items-center justify-between gap-2">
                        <span className="text-xs" style={{ color: 'var(--color-muted)' }}>{l}</span>
                        <span className="text-xs font-semibold" style={{ fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-ink)' }}>
                          {formatCurrency(v)}
                        </span>
                      </div>
                    ))}
                    <div className="col-span-2 flex items-center justify-between pt-1" style={{ borderTop: '1px dashed var(--color-line)' }}>
                      <span className="text-xs font-semibold" style={{ color: 'var(--color-muted)' }}>Alíquota efetiva</span>
                      <span className="text-xs font-bold" style={{ fontFamily: 'var(--font-mono, monospace)', color: accent }}>
                        {formatPercent(item.effective_rate)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* ── Pagamento mês a mês ─────────────────────────────────────── */}
              <div className="rounded-2xl overflow-hidden"
                style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
                <div className="flex items-center gap-2 px-5 py-3.5" style={{ borderBottom: '1px solid var(--color-line)' }}>
                  <CalendarDays size={15} style={{ color: 'var(--color-cobalt)' }} />
                  <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Pagamento mês a mês</span>
                </div>
                <div className="px-5 py-4">
                  <p className="text-xs mb-3" style={{ color: 'var(--color-muted)', lineHeight: 1.6 }}>
                    No Brasil os tributos sobre o faturamento são apurados e pagos <strong>todo mês</strong>.
                    Os valores abaixo consideram seu faturamento anual dividido igualmente pelos 12 meses —
                    na prática, cada mês varia conforme o faturamento daquele mês.
                  </p>

                  {[
                    { label: 'Hoje', monthly: result.current.total / 12, accent: 'var(--color-muted)', note: vencimentoHoje },
                    { label: 'Transição 2027', monthly: result.transition2027.total / 12, accent: 'var(--color-gold-hover, #e09418)',
                      note: 'Começam a CBS (no lugar de PIS/COFINS) e a IBS (no lugar de ICMS/ISS), recolhidas todo mês, enquanto os tributos antigos caem gradualmente até 2033.' },
                    { label: 'Reforma plena 2033', monthly: result.reform2033.total / 12, accent: 'var(--color-cobalt)',
                      note: 'Apenas CBS + IBS, em guia mensal (recolhimento previsto até o dia 20 do mês seguinte).' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-start gap-3 py-3" style={{ borderTop: '1px dashed var(--color-line)' }}>
                      <div style={{ minWidth: 112, flexShrink: 0 }}>
                        <p className="text-xs font-bold mb-0.5" style={{ color: row.accent, fontFamily: 'var(--font-heading, sans-serif)' }}>{row.label}</p>
                        <p className="text-sm font-black" style={{ fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-ink)' }}>
                          {formatCurrency(row.monthly)}
                          <span className="text-xs font-normal" style={{ color: 'var(--color-muted)' }}>/mês</span>
                        </p>
                      </div>
                      <p className="text-xs flex-1" style={{ color: 'var(--color-muted)', lineHeight: 1.5, marginTop: 1 }}>{row.note}</p>
                    </div>
                  ))}

                  <p className="text-xs mt-3 pt-3" style={{ color: 'var(--color-subtle)', borderTop: '1px solid var(--color-line)', lineHeight: 1.5 }}>
                    As datas de vencimento são as usuais e podem variar por estado, município e regime.
                    No Simples e no MEI, tudo é recolhido em uma guia única (DAS).
                  </p>
                </div>
              </div>

              {/* Disclaimer + save */}
              <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'var(--color-cobalt-light)' }}>
                <Info size={15} style={{ color: 'var(--color-cobalt)', flexShrink: 0, marginTop: 1 }} />
                <p className="text-xs leading-relaxed" style={{ color: 'var(--color-cobalt)' }}>
                  Estimativa com alíquotas de referência da Portaria Cotec 342. Créditos de entrada
                  não deduzidos (cálculo conservador). Consulte seu contador.
                </p>
              </div>

              <button onClick={handleSave} disabled={saved || saving}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-60"
                style={{
                  background: saved ? 'var(--color-success-bg)' : 'var(--color-surface-raised)',
                  color: saved ? 'var(--color-success)' : 'var(--color-muted)',
                  border: `1px solid ${saved ? '#bbf7d0' : 'var(--color-line)'}`,
                }}>
                <Save size={15} />
                {saved ? 'Salvo no histórico!' : saving ? 'Salvando...' : 'Salvar no histórico'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
