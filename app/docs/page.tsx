'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';

type Client = 'claude' | 'cursor' | 'api';

// ── Shared snippets ──────────────────────────────────────────────────────────

const CLAUDE_JSON = `{
  "mcpServers": {
    "aliq-tributario": {
      "type": "streamable-http",
      "url": "https://aliq.superasys.com.br/mcp"
    }
  }
}`;

const CURSOR_JSON = `{
  "mcpServers": {
    "aliq-tributario": {
      "url": "https://aliq.superasys.com.br/mcp"
    }
  }
}`;

const API_LIST = `curl -s -X POST https://aliq.superasys.com.br/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

const API_CALL = `curl -s -X POST https://aliq.superasys.com.br/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
      "name": "calcular_reforma_tributaria",
      "arguments": {
        "faturamento": 1800000,
        "regime": "lucro_presumido",
        "estado": "SP",
        "tipo_operacao": "mercadorias"
      }
    }
  }'`;

const TOOLS = [
  {
    name: 'calcular_reforma_tributaria',
    desc: 'Calcula o impacto da Reforma Tributária nos cenários Hoje, 2027 e 2033 para uma empresa.',
    params: [
      { name: 'faturamento',    type: 'number',  req: true,  desc: 'Faturamento anual bruto em reais' },
      { name: 'regime',         type: 'enum',    req: true,  desc: 'lucro_presumido | lucro_real | simples | mei' },
      { name: 'estado',         type: 'string',  req: true,  desc: 'UF em maiúsculas — SP, RJ, MG…' },
      { name: 'tipo_operacao',  type: 'enum',    req: true,  desc: 'mercadorias | servicos | misto' },
      { name: 'anexo_simples',  type: 'enum',    req: false, desc: 'I | II | III | IV | V (apenas Simples)' },
      { name: 'mix_ratio',      type: 'number',  req: false, desc: '0.0–1.0 — fração em mercadorias (apenas misto)' },
    ],
  },
  {
    name: 'comparar_regimes_tributarios',
    desc: 'Compara Lucro Presumido, Lucro Real e Simples Nacional lado a lado para o mesmo faturamento.',
    params: [
      { name: 'faturamento',   type: 'number', req: true, desc: 'Faturamento anual bruto em reais' },
      { name: 'estado',        type: 'string', req: true, desc: 'UF — SP, RJ, MG…' },
      { name: 'tipo_operacao', type: 'enum',   req: true, desc: 'mercadorias | servicos | misto' },
    ],
  },
  {
    name: 'listar_aliquotas_icms',
    desc: 'Retorna as alíquotas modais de ICMS de todos os 27 estados, ordenadas do menor para o maior.',
    params: [],
  },
];

const FAQS = [
  { q: 'Preciso ter conta no Aliq para usar o MCP?', a: 'Não. O servidor MCP é público e gratuito — basta apontar qualquer cliente compatível para o endpoint e já funciona.' },
  { q: 'Meus dados são armazenados?', a: 'Não. Cada chamada é processada em tempo real e descartada. Nenhuma informação é persistida no servidor.' },
  { q: 'Funciona com ChatGPT / Gemini?', a: 'Ainda não nativamente. ChatGPT e Gemini não suportam o protocolo MCP por enquanto. Funciona com Claude Desktop, Cursor, e qualquer cliente MCP compatível.' },
  { q: 'O que faço se a conexão falhar?', a: 'Verifique a página de Status para saber se o servidor está online. Se estiver tudo verde, revise o JSON de configuração e reinicie o cliente.' },
  { q: 'Os cálculos têm validade oficial?', a: 'Os cálculos são baseados nos repositórios públicos da Receita Federal (Portaria Cotec 342) e têm caráter informativo. Consulte seu contador para decisões fiscais.' },
];

// ── Sub-components ───────────────────────────────────────────────────────────

function CopyBtn({ text, id, copied, onCopy }: { text: string; id: string; copied: string | null; onCopy: (t: string, i: string) => void }) {
  const done = copied === id;
  return (
    <button
      onClick={() => onCopy(text, id)}
      title="Copiar"
      style={{
        display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none',
        cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-heading, sans-serif)',
        background: done ? '#ecfdf5' : 'rgba(255,255,255,0.12)',
        color: done ? '#059669' : 'rgba(255,255,255,0.75)',
        transition: 'all 0.15s',
      }}
    >
      {done ? <Check size={12} /> : <Copy size={12} />}
      {done ? 'Copiado!' : 'Copiar'}
    </button>
  );
}

function CodeBlock({ code, id, copied, onCopy, label }: { code: string; id: string; copied: string | null; onCopy: (t: string, i: string) => void; label?: string }) {
  return (
    <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
      <div style={{ background: '#0f2042', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {label && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{label}</span>}
        <div style={{ marginLeft: 'auto' }}>
          <CopyBtn text={code} id={id} copied={copied} onCopy={onCopy} />
        </div>
      </div>
      <pre style={{ margin: 0, padding: '16px 20px', background: '#071d3f', color: '#e2e8f0', fontSize: 13, lineHeight: 1.65, overflowX: 'auto', fontFamily: 'var(--font-mono, monospace)' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 20 }}>
      <div style={{ flexShrink: 0, width: 36, height: 36, borderRadius: '50%', background: '#e8effc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 14, fontWeight: 900, color: '#1550c8', fontFamily: 'var(--font-heading, sans-serif)' }}>{n}</span>
      </div>
      <div style={{ flex: 1, paddingTop: 7, paddingBottom: 24 }}>
        <p style={{ margin: '0 0 12px', fontWeight: 700, fontSize: 15, color: '#0a1628', fontFamily: 'var(--font-heading, sans-serif)' }}>{title}</p>
        {children}
      </div>
    </div>
  );
}

function Callout({ children, type = 'info' }: { children: React.ReactNode; type?: 'info' | 'tip' | 'warn' }) {
  const styles = {
    info: { bg: '#e8effc', border: '#c3d3f7', color: '#1e40af', label: 'Info' },
    tip:  { bg: '#ecfdf5', border: '#6ee7b7', color: '#065f46', label: 'Dica' },
    warn: { bg: '#fffbeb', border: '#fde68a', color: '#92400e', label: 'Atenção' },
  }[type];
  return (
    <div style={{ padding: '12px 16px', borderRadius: 10, background: styles.bg, border: `1px solid ${styles.border}`, fontSize: 13, color: styles.color, lineHeight: 1.6, marginTop: 12 }}>
      <strong>{styles.label}:</strong> {children}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function DocsPage() {
  const [client, setClient] = useState<Client>('claude');
  const [copied, setCopied] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(id);
    setTimeout(() => setCopied(null), 2500);
  };

  const clients: { id: Client; label: string; tag?: string }[] = [
    { id: 'claude', label: 'Claude Desktop', tag: 'Recomendado' },
    { id: 'cursor', label: 'Cursor / VS Code' },
    { id: 'api',    label: 'API direta' },
  ];

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--color-page)', fontFamily: 'var(--font-body, sans-serif)' }}>

      {/* Nav */}
      <nav style={{ background: '#071d3f', borderBottom: '1px solid rgba(255,255,255,0.08)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ fontFamily: 'var(--font-heading, sans-serif)', fontWeight: 900, fontSize: 18, color: 'white', textDecoration: 'none', letterSpacing: '-0.03em' }}>
            Aliq<span style={{ color: '#f5a623' }}>.</span>
          </Link>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <Link href="/status"    style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Status</Link>
            <Link href="/changelog" style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}>Changelog</Link>
            <Link href="/entrar"    style={{ fontSize: 13, fontWeight: 600, color: 'white', textDecoration: 'none', background: 'rgba(255,255,255,0.1)', padding: '6px 14px', borderRadius: 8 }}>Entrar</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ background: 'linear-gradient(160deg, #071d3f 0%, #0f3270 100%)', padding: '56px 24px 48px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(245,166,35,0.15)', border: '1px solid rgba(245,166,35,0.3)', borderRadius: 20, padding: '5px 14px', marginBottom: 20 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#f5a623', flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: '#f5a623', fontWeight: 600, fontFamily: 'var(--font-heading, sans-serif)', letterSpacing: '0.03em' }}>MCP — Model Context Protocol</span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-heading, sans-serif)', fontSize: 'clamp(28px,5vw,42px)', fontWeight: 900, color: 'white', margin: '0 0 16px', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Conecte sua IA ao Aliq
          </h1>
          <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.65)', maxWidth: 540, margin: '0 0 28px', lineHeight: 1.6 }}>
            Em menos de 2 minutos seu assistente poderá calcular o impacto da Reforma Tributária direto na conversa, sem copiar e colar nada.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', width: 'fit-content' }}>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', fontFamily: 'var(--font-mono, monospace)' }}>Endpoint</span>
            <code style={{ fontSize: 13, color: '#a5b4fc', fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.01em' }}>
              https://aliq.superasys.com.br/mcp
            </code>
            <CopyBtn text="https://aliq.superasys.com.br/mcp" id="endpoint-hero" copied={copied} onCopy={copy} />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>

        {/* Client tabs */}
        <div style={{ display: 'flex', gap: 8, marginTop: 32, marginBottom: 32, flexWrap: 'wrap' }}>
          {clients.map(c => (
            <button
              key={c.id}
              onClick={() => setClient(c.id)}
              style={{
                padding: '10px 20px', borderRadius: 10, cursor: 'pointer', fontFamily: 'var(--font-heading, sans-serif)',
                fontSize: 13, fontWeight: 700, transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 8,
                background: client === c.id ? '#1550c8' : 'white',
                color: client === c.id ? 'white' : '#4a5568',
                boxShadow: client === c.id ? '0 4px 12px rgba(21,80,200,0.3)' : '0 1px 3px rgba(0,0,0,0.08)',
                border: client !== c.id ? '1px solid var(--color-line)' : 'none',
              }}
            >
              {c.label}
              {c.tag && (
                <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: client === c.id ? 'rgba(255,255,255,0.2)' : '#ecfdf5', color: client === c.id ? 'white' : '#059669', fontWeight: 700, letterSpacing: '0.03em' }}>
                  {c.tag}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Claude Desktop ── */}
        {client === 'claude' && (
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--color-line)', padding: '32px 32px 8px', boxShadow: '0 2px 8px rgba(7,29,63,0.06)' }}>

            <Step n={1} title="Baixe o Claude Desktop">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Se ainda não tem, baixe gratuitamente em <strong>claude.ai/download</strong>.
                Disponível para Windows e macOS.
              </p>
              <a href="https://claude.ai/download" target="_blank" rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#1550c8', textDecoration: 'none', fontFamily: 'var(--font-heading, sans-serif)' }}>
                Baixar Claude Desktop <ExternalLink size={12} />
              </a>
            </Step>

            <Step n={2} title="Abra o arquivo de configuração">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                O Claude Desktop usa um arquivo JSON para registrar servidores MCP. Localize-o no seu sistema:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: '#f8faff', border: '1px solid var(--color-line)' }}>
                  <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 700, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Windows</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <code style={{ fontSize: 13, color: '#1550c8', fontFamily: 'var(--font-mono, monospace)' }}>%APPDATA%\Claude\claude_desktop_config.json</code>
                    <CopyBtn text="%APPDATA%\\Claude\\claude_desktop_config.json" id="path-win" copied={copied} onCopy={copy} />
                  </div>
                </div>
                <div style={{ padding: '10px 14px', borderRadius: 8, background: '#f8faff', border: '1px solid var(--color-line)' }}>
                  <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 700, color: '#718096', textTransform: 'uppercase', letterSpacing: '0.05em' }}>macOS</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <code style={{ fontSize: 13, color: '#1550c8', fontFamily: 'var(--font-mono, monospace)' }}>~/Library/Application Support/Claude/claude_desktop_config.json</code>
                    <CopyBtn text="~/Library/Application Support/Claude/claude_desktop_config.json" id="path-mac" copied={copied} onCopy={copy} />
                  </div>
                </div>
              </div>
              <Callout type="tip">
                No Windows: pressione <strong>Win + R</strong>, cole <code style={{ fontFamily: 'var(--font-mono)', background: '#ecfdf5', padding: '1px 5px', borderRadius: 3 }}>%APPDATA%\Claude</code> e clique OK — a pasta abre direto.
              </Callout>
            </Step>

            <Step n={3} title="Cole o JSON no arquivo">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Abra o arquivo com qualquer editor de texto (Bloco de Notas, VS Code…) e substitua o conteúdo pelo JSON abaixo. Se já tiver outros servidores MCP, adicione apenas a chave <code style={{ fontFamily: 'var(--font-mono)', background: '#f0f4ff', padding: '1px 5px', borderRadius: 3, fontSize: 13 }}>aliq-tributario</code> dentro de <code style={{ fontFamily: 'var(--font-mono)', background: '#f0f4ff', padding: '1px 5px', borderRadius: 3, fontSize: 13 }}>mcpServers</code>.
              </p>
              <CodeBlock code={CLAUDE_JSON} id="claude-json" copied={copied} onCopy={copy} label="claude_desktop_config.json" />
            </Step>

            <Step n={4} title="Salve e reinicie o Claude Desktop">
              <p style={{ margin: 0, fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Salve o arquivo, feche o Claude Desktop completamente (inclusive da bandeja do sistema no Windows) e abra de novo.
              </p>
              <Callout type="warn">
                Um simples Ctrl+W não basta — o app precisa ser encerrado por completo pelo ícone na bandeja/barra de menu.
              </Callout>
            </Step>

            <Step n={5} title="Pronto! Teste agora">
              <p style={{ margin: '0 0 14px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Abra uma nova conversa no Claude Desktop e veja o ícone 🔧 que indica ferramentas disponíveis. Depois experimente perguntar:
              </p>
              {[
                'Qual o impacto da reforma tributária para uma empresa de R$ 2 mi no Lucro Presumido em SP?',
                'Compare os regimes tributários para faturamento de R$ 500 mil em serviços no RJ.',
                'Liste os estados com menor ICMS.',
              ].map((prompt, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8, padding: '10px 14px', borderRadius: 10, background: '#f8faff', border: '1px solid var(--color-line)' }}>
                  <span style={{ fontSize: 14, flex: 1, color: '#2d3748', fontStyle: 'italic', lineHeight: 1.5 }}>"{prompt}"</span>
                  <CopyBtn text={prompt} id={`prompt-${i}`} copied={copied} onCopy={copy} />
                </div>
              ))}
            </Step>
          </div>
        )}

        {/* ── Cursor / VS Code ── */}
        {client === 'cursor' && (
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--color-line)', padding: '32px 32px 8px', boxShadow: '0 2px 8px rgba(7,29,63,0.06)' }}>

            <Step n={1} title="Verifique a versão do Cursor">
              <p style={{ margin: 0, fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                O suporte a MCP foi adicionado no Cursor a partir da versão <strong>0.44</strong>. Verifique em <em>Help → About</em> e atualize se necessário.
              </p>
            </Step>

            <Step n={2} title="Abra as configurações MCP">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Duas formas de configurar:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid var(--color-line)', background: '#f8faff' }}>
                  <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 13, color: '#0a1628', fontFamily: 'var(--font-heading, sans-serif)' }}>Opção A — pelo menu</p>
                  <p style={{ margin: 0, fontSize: 13, color: '#4a5568' }}>
                    <strong>Cursor → Settings → MCP</strong> e clique em <em>Add new MCP server</em>.
                  </p>
                </div>
                <div style={{ padding: '12px 16px', borderRadius: 10, border: '1px solid var(--color-line)', background: '#f8faff' }}>
                  <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: 13, color: '#0a1628', fontFamily: 'var(--font-heading, sans-serif)' }}>Opção B — editar arquivo</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', margin: '4px 0' }}>
                    <code style={{ fontSize: 13, color: '#1550c8', fontFamily: 'var(--font-mono, monospace)' }}>~/.cursor/mcp.json</code>
                    <CopyBtn text="~/.cursor/mcp.json" id="cursor-path" copied={copied} onCopy={copy} />
                  </div>
                </div>
              </div>
            </Step>

            <Step n={3} title="Cole o JSON">
              <CodeBlock code={CURSOR_JSON} id="cursor-json" copied={copied} onCopy={copy} label="~/.cursor/mcp.json" />
              <Callout type="tip">
                Se já usa o Cursor com outros servidores MCP, adicione apenas a chave <code style={{ fontFamily: 'var(--font-mono)', background: '#ecfdf5', padding: '1px 5px', borderRadius: 3 }}>aliq-tributario</code> ao objeto existente.
              </Callout>
            </Step>

            <Step n={4} title="Reinicie o Cursor">
              <p style={{ margin: 0, fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                Feche e reabra o Cursor. Na barra do chat (<strong>Cmd/Ctrl + L</strong>), deve aparecer o nome <strong>aliq-tributario</strong> na lista de ferramentas disponíveis.
              </p>
            </Step>

            <Step n={5} title="Teste no chat do Cursor">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                No chat (modo Agent), pergunte diretamente. O Cursor vai chamar a ferramenta automaticamente:
              </p>
              {[
                'Qual o impacto da reforma tributária para R$ 1,8 mi em SP no Lucro Presumido?',
                'Compare os regimes tributários para uma empresa de serviços de R$ 800 mil no RS.',
              ].map((prompt, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8, padding: '10px 14px', borderRadius: 10, background: '#f8faff', border: '1px solid var(--color-line)' }}>
                  <span style={{ fontSize: 14, flex: 1, color: '#2d3748', fontStyle: 'italic', lineHeight: 1.5 }}>"{prompt}"</span>
                  <CopyBtn text={prompt} id={`cursor-prompt-${i}`} copied={copied} onCopy={copy} />
                </div>
              ))}
            </Step>

          </div>
        )}

        {/* ── API direta ── */}
        {client === 'api' && (
          <div style={{ background: 'white', borderRadius: 20, border: '1px solid var(--color-line)', padding: '32px 32px 8px', boxShadow: '0 2px 8px rgba(7,29,63,0.06)' }}>

            <Step n={1} title="Protocolo">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568', lineHeight: 1.6 }}>
                O servidor usa <strong>MCP over Streamable HTTP</strong> (JSON-RPC 2.0). Cada requisição é um <code style={{ fontFamily: 'var(--font-mono)', background: '#f0f4ff', padding: '1px 5px', borderRadius: 3, fontSize: 13 }}>POST /mcp</code> com body JSON e header <code style={{ fontFamily: 'var(--font-mono)', background: '#f0f4ff', padding: '1px 5px', borderRadius: 3, fontSize: 13 }}>Accept: application/json, text/event-stream</code>. Sem sessão, sem autenticação.
              </p>
              <div style={{ padding: '10px 16px', borderRadius: 8, background: '#f8faff', border: '1px solid var(--color-line)', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: '#e8effc', color: '#1550c8', fontFamily: 'var(--font-heading, sans-serif)' }}>POST</span>
                <code style={{ fontSize: 13, color: '#1550c8', fontFamily: 'var(--font-mono, monospace)' }}>https://aliq.superasys.com.br/mcp</code>
                <CopyBtn text="https://aliq.superasys.com.br/mcp" id="api-url" copied={copied} onCopy={copy} />
              </div>
            </Step>

            <Step n={2} title="Listar ferramentas disponíveis">
              <CodeBlock code={API_LIST} id="api-list" copied={copied} onCopy={copy} label="curl" />
            </Step>

            <Step n={3} title="Chamar uma ferramenta">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568' }}>Exemplo: calcular impacto para uma empresa em SP.</p>
              <CodeBlock code={API_CALL} id="api-call" copied={copied} onCopy={copy} label="curl" />
              <Callout type="info">
                A resposta vem no formato SSE (<code style={{ fontFamily: 'var(--font-mono)', background: '#e8effc', padding: '1px 5px', borderRadius: 3 }}>event: message\ndata: {"{"}"result":…{"}"}</code>). Em linguagens como Python/Node, use um cliente SSE ou leia a linha que começa com <code style={{ fontFamily: 'var(--font-mono)', background: '#e8effc', padding: '1px 5px', borderRadius: 3 }}>data:</code>.
              </Callout>
            </Step>

            <Step n={4} title="Health check">
              <p style={{ margin: '0 0 12px', fontSize: 14, color: '#4a5568' }}>Para monitoramento, use o endpoint dedicado:</p>
              <CodeBlock code={`curl https://aliq.superasys.com.br/mcp/health`} id="api-health" copied={copied} onCopy={copy} label="curl" />
            </Step>

          </div>
        )}

        {/* ── Tools reference ── */}
        <div style={{ marginTop: 48 }}>
          <h2 style={{ fontFamily: 'var(--font-heading, sans-serif)', fontSize: 20, fontWeight: 900, color: '#0a1628', margin: '0 0 20px', letterSpacing: '-0.02em' }}>
            Ferramentas disponíveis
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {TOOLS.map(tool => (
              <div key={tool.name} style={{ background: 'white', borderRadius: 14, border: '1px solid var(--color-line)', overflow: 'hidden', boxShadow: '0 1px 3px rgba(7,29,63,0.05)' }}>
                <div style={{ padding: '16px 20px', borderBottom: tool.params.length ? '1px solid var(--color-line)' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <code style={{ fontSize: 13, fontWeight: 700, color: '#1550c8', fontFamily: 'var(--font-mono, monospace)', background: '#e8effc', padding: '3px 8px', borderRadius: 6 }}>
                      {tool.name}
                    </code>
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: 14, color: '#4a5568', lineHeight: 1.5 }}>{tool.desc}</p>
                </div>
                {tool.params.length > 0 && (
                  <div style={{ padding: '0 20px' }}>
                    {tool.params.map((p, i) => (
                      <div key={p.name} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: i < tool.params.length - 1 ? '1px solid var(--color-line)' : 'none', flexWrap: 'wrap' }}>
                        <code style={{ fontSize: 12, color: '#0a1628', fontFamily: 'var(--font-mono, monospace)', minWidth: 160, flexShrink: 0 }}>{p.name}</code>
                        <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 4, background: '#f0f4ff', color: '#4a5568', flexShrink: 0, marginTop: 1, fontFamily: 'var(--font-mono, monospace)' }}>{p.type}</span>
                        {p.req
                          ? <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#fef3c7', color: '#92400e', fontWeight: 700, flexShrink: 0, marginTop: 2, letterSpacing: '0.03em', fontFamily: 'var(--font-heading, sans-serif)' }}>obrigatório</span>
                          : <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#f0fdf4', color: '#166534', fontWeight: 700, flexShrink: 0, marginTop: 2, letterSpacing: '0.03em', fontFamily: 'var(--font-heading, sans-serif)' }}>opcional</span>
                        }
                        <span style={{ fontSize: 13, color: '#718096', lineHeight: 1.5 }}>{p.desc}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── FAQ ── */}
        <div style={{ marginTop: 48 }}>
          <h2 style={{ fontFamily: 'var(--font-heading, sans-serif)', fontSize: 20, fontWeight: 900, color: '#0a1628', margin: '0 0 16px', letterSpacing: '-0.02em' }}>
            Dúvidas frequentes
          </h2>
          <div style={{ background: 'white', borderRadius: 16, border: '1px solid var(--color-line)', overflow: 'hidden', boxShadow: '0 1px 3px rgba(7,29,63,0.05)' }}>
            {FAQS.map((faq, i) => (
              <div key={i} style={{ borderBottom: i < FAQS.length - 1 ? '1px solid var(--color-line)' : 'none' }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ width: '100%', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#0a1628', fontFamily: 'var(--font-heading, sans-serif)', lineHeight: 1.4 }}>{faq.q}</span>
                  <span style={{ flexShrink: 0, color: '#718096' }}>
                    {openFaq === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                </button>
                {openFaq === i && (
                  <div style={{ padding: '0 20px 16px' }}>
                    <p style={{ margin: 0, fontSize: 14, color: '#4a5568', lineHeight: 1.65 }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--color-line)', padding: '20px 24px', textAlign: 'center', fontSize: 12, color: '#718096' }}>
        <span style={{ fontWeight: 700, fontFamily: 'var(--font-heading, sans-serif)', color: '#4a5568' }}>Aliq.</span>
        {' — '}
        <Link href="/status"    style={{ color: '#1550c8', textDecoration: 'none' }}>Status</Link>
        {' · '}
        <Link href="/changelog" style={{ color: '#1550c8', textDecoration: 'none' }}>Changelog</Link>
        {' · Baseado nos repositórios oficiais da Receita Federal (MIT).'}
      </footer>

    </div>
  );
}
