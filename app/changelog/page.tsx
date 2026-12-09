import Link from 'next/link';

const entries = [
  {
    version: '1.1.0',
    date: '09 Dez 2026',
    items: [
      { type: 'new',  text: 'Servidor MCP — integra Claude Desktop, Cursor e qualquer cliente MCP' },
      { type: 'new',  text: 'Documentação interativa (/docs) com guia passo a passo por cliente' },
      { type: 'new',  text: 'Página de status em tempo real (/status)' },
      { type: 'new',  text: 'Changelog (/changelog)' },
      { type: 'new',  text: 'Favicon' },
    ],
  },
  {
    version: '1.0.0',
    date: '09 Dez 2026',
    items: [
      { type: 'new',  text: 'Landing page com busca de CNPJ ao vivo (cnpj.ws)' },
      { type: 'new',  text: 'Calculadora CBS/IBS/IS — 3 cenários: Hoje, 2027 e 2033' },
      { type: 'new',  text: 'Suporte a Lucro Presumido, Lucro Real, Simples Nacional (5 Anexos) e MEI' },
      { type: 'new',  text: 'Alíquotas ICMS para todos os 27 estados' },
      { type: 'new',  text: 'Dashboard responsivo — sidebar no desktop, bottom nav no mobile' },
      { type: 'new',  text: 'Histórico de simulações com delta colorido' },
      { type: 'new',  text: 'Cadastro com preenchimento automático por CNPJ' },
    ],
  },
];

const tagStyle: Record<string, { label: string; bg: string; color: string }> = {
  new:  { label: 'Novo',     bg: '#ecfdf5', color: '#059669' },
  fix:  { label: 'Correção', bg: '#fef2f2', color: '#dc2626' },
  impr: { label: 'Melhoria', bg: '#e8effc', color: '#1550c8' },
};

export default function ChangelogPage() {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-page)', fontFamily: 'var(--font-body, sans-serif)' }}>

      {/* Nav */}
      <nav style={{ background: '#071d3f', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 18, color: 'white', textDecoration: 'none', letterSpacing: '-0.03em' }}>
            Aliq<span style={{ color: '#f5a623' }}>.</span>
          </Link>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <Link href="/docs"      style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Docs</Link>
            <Link href="/status"    style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Status</Link>
            <Link href="/entrar"    style={{ fontSize: 13, fontWeight: 600, color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.1)', padding: '6px 14px', borderRadius: 8 }}>Entrar</Link>
          </div>
        </div>
      </nav>

      <main style={{ maxWidth: 800, margin: '0 auto', padding: '48px 24px 80px' }}>

        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontFamily: 'var(--font-heading, sans-serif)', fontSize: 28, fontWeight: 900, color: '#0a1628', margin: '0 0 8px', letterSpacing: '-0.03em' }}>
            Changelog
          </h1>
          <p style={{ color: '#4a5568', fontSize: 15, margin: 0 }}>
            Histórico de versões do Aliq.
          </p>
        </div>

        <div style={{ position: 'relative' }}>
          {/* Vertical line */}
          <div style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: 2, background: 'var(--color-line)', borderRadius: 2 }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
            {entries.map((entry) => (
              <div key={entry.version} style={{ paddingLeft: 28, position: 'relative' }}>
                {/* Dot on timeline */}
                <div style={{ position: 'absolute', left: -5, top: 6, width: 12, height: 12, borderRadius: '50%', background: '#1550c8', border: '2px solid var(--color-page)', boxSizing: 'border-box' }} />

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
                  <span style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 20, color: '#0a1628', letterSpacing: '-0.02em' }}>
                    v{entry.version}
                  </span>
                  <span style={{ fontSize: 13, color: '#718096' }}>{entry.date}</span>
                </div>

                {/* Items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {entry.items.map((item, i) => {
                    const tag = tagStyle[item.type] ?? tagStyle.new;
                    return (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4,
                          background: tag.bg, color: tag.color,
                          fontFamily: 'var(--font-heading, sans-serif)',
                          whiteSpace: 'nowrap', marginTop: 2,
                          textTransform: 'uppercase', letterSpacing: '0.03em',
                        }}>
                          {tag.label}
                        </span>
                        <span style={{ fontSize: 14, color: '#2d3748', lineHeight: 1.5 }}>{item.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>

      <footer style={{ borderTop: '1px solid var(--color-line)', padding: '20px 24px', textAlign: 'center', fontSize: 12, color: '#718096' }}>
        <span style={{ fontWeight: 700, fontFamily: 'var(--font-heading, sans-serif)', color: '#4a5568' }}>Aliq.</span>
        {' '}— Baseado nos repositórios oficiais da Receita Federal (MIT).{' '}
        <Link href="/status" style={{ color: '#1550c8', textDecoration: 'none' }}>Status</Link>
        {' · '}
        <Link href="/docs" style={{ color: '#1550c8', textDecoration: 'none' }}>Docs</Link>
      </footer>
    </div>
  );
}
