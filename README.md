# Aliq — Calculadora da Reforma Tributária 2027

> Descubra em segundos o impacto do IVA Dual na sua empresa. Gratuito, sem cadastro de cartão, disponível para qualquer regime tributário.

**[→ Acesse agora em aliq.superasys.com.br](https://aliq.superasys.com.br)**

---

## Por que o Aliq existe

A **Emenda Constitucional 132/2023** é a maior reforma tributária do Brasil em 50 anos. Ela substitui cinco impostos fragmentados — PIS, COFINS, ICMS, ISS e IPI — por um sistema de IVA Dual composto por:

| Tributo | Alíquota de referência | Substitui |
|---------|------------------------|-----------|
| **CBS** (Contribuição sobre Bens e Serviços) | 8,8% | PIS + COFINS |
| **IBS** (Imposto sobre Bens e Serviços) | 17,7% (estadual 16,95% + municipal 0,75%) | ICMS + ISS |
| **IS** (Imposto Seletivo) | variável por produto | IPI (parcial) |

O problema: **ninguém sabe quanto vai pagar.** O sistema antigo tem 27 alíquotas de ICMS diferentes, mais de 5.000 alíquotas de ISS municipais, e regras especiais para Simples Nacional, MEI, Lucro Presumido e Lucro Real. A transição começa em 2027 com incidência dual (os dois sistemas coexistem ao mesmo tempo) e só termina em 2033 com a reforma plena.

Contadores e empresários precisam responder uma pergunta muito concreta: **"Como minha empresa, com meu CNPJ, no meu estado, vai ser afetada?"**

O Aliq foi construído exatamente para isso.

---

## O que o sistema faz

### Calculadora de Impacto

Informe o faturamento, o regime tributário, o estado e o tipo de operação. O Aliq devolve três cenários lado a lado:

- **Hoje** — carga atual com PIS/COFINS, ICMS/ISS (ou DAS no Simples/MEI)
- **Transição 2027** — incidência dual: impostos antigos reduzidos ~10% + CBS e IBS em alíquotas parciais
- **Reforma Plena 2033** — CBS 8,8% + IBS 17,7%, sem os impostos antigos

O resultado mostra a variação absoluta em reais e a variação percentual, com indicação clara de aumento, redução ou neutralidade.

### Cobertura completa de regimes

| Regime | Como o Aliq calcula |
|--------|---------------------|
| **MEI** | DAS ~5% flat; impacto da reforma sobre o teto de faturamento |
| **Simples Nacional** | Tabelas LC 123, Anexos I a V; CBS/IBS absorvidos a 30% das alíquotas de referência no Simples pós-reforma |
| **Lucro Presumido** | PIS 0,65% + COFINS 3% cumulativos + ICMS pela alíquota modal do estado + ISS mínimo 2% |
| **Lucro Real** | Mesma base do Presumido para estimativa; crédito de entrada estimado em 40% da alíquota bruta |

### ICMS por estado — 27 estados cobertos

Alíquotas modais já carregadas, de 17% (ES, MT, MS, SC) a 22% (MA, RJ). O cálculo usa a alíquota específica do estado informado no cadastro — não uma média nacional.

### Histórico de simulações

Cada cálculo fica salvo com timestamp e delta colorido (verde = redução, vermelho = aumento), permitindo comparar cenários diferentes ao longo do tempo.

### Busca automática de CNPJ

No cadastro, basta digitar o CNPJ. O sistema consulta a API pública da Receita Federal e preenche razão social, regime tributário inferido, estado e CNAE automaticamente.

---

## Comece agora — é gratuito

**[→ Cadastre sua empresa em aliq.superasys.com.br](https://aliq.superasys.com.br/cadastro)**

O cadastro leva menos de 30 segundos: informe o CNPJ e os dados da empresa são preenchidos automaticamente.

---

## Integração com IA — MCP Server

O Aliq expõe suas calculadoras como **ferramentas de IA** via [Model Context Protocol (MCP)](https://modelcontextprotocol.io), permitindo que Claude Desktop, Cursor, Continue e qualquer cliente MCP execute cálculos tributários diretamente no chat, sem abrir o navegador.

```
Endpoint MCP: https://aliq.superasys.com.br/mcp
```

### Ferramentas disponíveis

| Ferramenta | O que faz |
|------------|-----------|
| `calcular_reforma_tributaria` | Calcula os três cenários (hoje / 2027 / 2033) para uma empresa com faturamento, regime, estado e tipo de operação informados |
| `listar_aliquotas_icms` | Retorna as alíquotas modais de ICMS dos 27 estados ordenadas da menor para a maior |
| `comparar_regimes_tributarios` | Compara Lucro Presumido, Lucro Real e Simples (Anexos I-III) lado a lado para o mesmo faturamento — útil para planejamento de regime |

### Configurando no Claude Desktop

Edite o arquivo `claude_desktop_config.json`:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "aliq": {
      "type": "streamable-http",
      "url": "https://aliq.superasys.com.br/mcp"
    }
  }
}
```

Reinicie o Claude Desktop. As ferramentas `calcular_reforma_tributaria`, `listar_aliquotas_icms` e `comparar_regimes_tributarios` estarão disponíveis.

### Configurando no Cursor

Vá em **Settings → MCP → Add new global MCP server** e adicione:

```json
{
  "aliq": {
    "url": "https://aliq.superasys.com.br/mcp"
  }
}
```

### Chamada direta via HTTP (JSON-RPC 2.0)

```bash
curl -X POST https://aliq.superasys.com.br/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "calcular_reforma_tributaria",
      "arguments": {
        "faturamento": 1800000,
        "regime": "lucro_presumido",
        "estado": "SP",
        "tipo_operacao": "servicos"
      }
    }
  }'
```

Documentação interativa completa em [aliq.superasys.com.br/docs](https://aliq.superasys.com.br/docs).

---

## Stack tecnológica

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 16.5 (App Router) |
| Estilo | Tailwind CSS 4 (`@theme` block nativo, sem arquivo de config) |
| Linguagem | TypeScript 5 |
| Tipografia | Plus Jakarta Sans · DM Sans · DM Mono via `next/font/google` |
| Banco de dados | PostgreSQL 16 (Docker) |
| Auth do usuário | `localStorage` (sessão client-side) |
| Auth do admin | Cookie HttpOnly com token HMAC-SHA256 |
| Servidor MCP | Node.js + Express + `@modelcontextprotocol/sdk` (StreamableHTTP stateless) |
| Infra | VPS Linux + PM2 + Caddy (reverse proxy + TLS automático via Let's Encrypt) |

---

## Arquitetura

```
Usuário / IA
     │
     ▼
 Caddy  (TLS automático, reverse proxy)
     │
     ├── /mcp*  ──►  PM2: aliq-mcp  (porta 3021)
     │                   MCP Server (Node.js + Express)
     │                   3 ferramentas: calcular / listar / comparar
     │
     └── /*     ──►  PM2: aliq      (porta 3020)
                         Next.js App Router
                         │
                         ├── /api/register        → salva usuário no Postgres + dispara webhooks
                         ├── /api/admin/*          → painel admin (cookie HMAC)
                         ├── /api/status           → health check dos serviços
                         └── /api/cnpj/[cnpj]      → proxy para publica.cnpj.ws
                                       │
                                       └── PostgreSQL  (Docker, 127.0.0.1:5432)
                                               ├── users
                                               ├── webhooks
                                               └── webhook_deliveries
```

---

## Painel Admin

Acesse `/admin` para gerenciar o sistema:

**Usuários** — visualize todos os cadastros com CNPJ, regime tributário, UF e data. Delete usuários com confirmação inline. Cards de stats: total, esta semana, este mês.

**Webhooks** — configure endpoints HTTP para receber notificações em tempo real:

- Adicione qualquer URL (Discord, Slack, endpoint próprio)
- Escolha quais eventos disparam (`user.registered`, `*` para todos)
- Configure um `secret` para verificar a assinatura HMAC-SHA256
- Teste o webhook na hora e veja o HTTP status de retorno
- Pause e reative sem excluir

### Formato do payload (webhook)

```json
{
  "id": "evt_1734000000_abc123",
  "event": "user.registered",
  "timestamp": "2026-12-09T22:08:56.351Z",
  "data": {
    "id": "uuid",
    "email": "contato@empresa.com.br",
    "nome": "Maria Silva",
    "cnpj": "12345678000199",
    "regime": "simples",
    "uf": "SP"
  }
}
```

Se um `secret` for configurado, o header `X-Aliq-Signature: sha256=<HMAC-SHA256>` é incluído — mesmo formato dos GitHub Webhooks.

---

## Rodando localmente

### Pré-requisitos

- Node.js 20+
- PostgreSQL 14+ (ou Docker)

### Instalação

```bash
# 1. Clone o repositório
git clone https://github.com/m0tekferreira-code/aliq.git
cd aliq

# 2. Instale as dependências da aplicação
npm install

# 3. Instale as dependências do servidor MCP
cd mcp-server && npm install && cd ..

# 4. Crie as variáveis de ambiente
cp .env.local.example .env.local
# edite .env.local com suas credenciais

# 5. Crie as tabelas no banco (veja schema abaixo)
psql -h 127.0.0.1 -U seu_usuario -d aliq < schema.sql

# 6. Inicie em modo desenvolvimento
npm run dev
```

Acesse `http://localhost:3000`.

### Variáveis de ambiente

Crie `.env.local` na raiz do projeto:

```env
# Banco de dados
PG_HOST=127.0.0.1
PG_PORT=5432
PG_DB=aliq
PG_USER=seu_usuario
PG_PASSWORD=sua_senha

# Painel Admin
ADMIN_PASSWORD=escolha_uma_senha_forte
ADMIN_SECRET=string_aleatoria_minimo_32_chars

# MCP (URL interna — só necessário em produção)
MCP_INTERNAL_URL=http://localhost:3021
```

Gere o `ADMIN_SECRET` com:

```bash
openssl rand -hex 32
```

### Schema do banco de dados

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  nome          TEXT NOT NULL,
  cnpj          TEXT,
  razao_social  TEXT,
  nome_fantasia TEXT,
  regime        TEXT,
  uf            TEXT,
  municipio     TEXT,
  cnae          TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhooks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url         TEXT NOT NULL,
  events      TEXT[] NOT NULL DEFAULT ARRAY['*'],
  secret      TEXT,
  description TEXT,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id   UUID REFERENCES webhooks(id) ON DELETE CASCADE,
  event        TEXT NOT NULL,
  payload      JSONB NOT NULL,
  status_code  INT,
  error        TEXT,
  delivered_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Servidor MCP em desenvolvimento

```bash
cd mcp-server
npm run dev    # inicia na porta 3021
```

---

## Estrutura de arquivos

```
aliq/
├── app/
│   ├── admin/                      Painel administrativo
│   │   ├── page.tsx                  Login
│   │   ├── usuarios/page.tsx         Tabela de usuários cadastrados
│   │   └── webhooks/page.tsx         Configuração de webhooks
│   ├── api/
│   │   ├── admin/                    Rotas protegidas (auth, users, webhooks)
│   │   ├── cnpj/[cnpj]/route.ts      Proxy para publica.cnpj.ws
│   │   ├── register/route.ts         Salva usuário + dispara webhooks
│   │   └── status/route.ts           Health check dos serviços
│   ├── cadastro/page.tsx             Fluxo 2 etapas: CNPJ → criação de conta
│   ├── dashboard/                    Área autenticada
│   │   ├── calculadora/page.tsx        Calculadora principal
│   │   ├── historico/page.tsx          Histórico de simulações
│   │   └── perfil/page.tsx             Dados da empresa
│   ├── docs/page.tsx                 Guia de integração MCP
│   ├── status/page.tsx               Status em tempo real (atualiza a cada 30s)
│   ├── changelog/page.tsx            Histórico de versões
│   └── page.tsx                      Landing page
├── lib/
│   ├── calculators.ts                Motor de cálculo (27 estados, 4 regimes, 3 cenários)
│   ├── cnpj.ts                       Consulta CNPJ e inferência de regime
│   ├── db.ts                         Pool de conexão PostgreSQL (singleton)
│   ├── admin-auth.ts                 Token HMAC-SHA256 + cookie de sessão admin
│   ├── webhooks.ts                   Dispatcher de webhooks (fire-and-forget)
│   └── utils.ts                      Formatadores, validadores, utilidades
└── mcp-server/
    └── src/
        ├── index.ts                  Servidor MCP (Express + StreamableHTTP stateless)
        └── calculators.ts            Motor de cálculo (cópia Node puro, sem browser APIs)
```

---

## Páginas disponíveis

| URL | Descrição |
|-----|-----------|
| `/` | Landing page com demonstração |
| `/cadastro` | Cadastro com preenchimento automático por CNPJ |
| `/entrar` | Login |
| `/dashboard` | Visão geral com estatísticas |
| `/dashboard/calculadora` | Calculadora de impacto da reforma |
| `/dashboard/historico` | Histórico de simulações |
| `/dashboard/perfil` | Dados da empresa |
| `/docs` | Guia de integração MCP |
| `/status` | Status em tempo real dos serviços |
| `/changelog` | Histórico de versões do sistema |

---

## Fonte das alíquotas

As alíquotas da reforma (CBS 8,8%, IBS 17,7%) são baseadas na **Portaria Cotec 342** e nos repositórios oficiais da Receita Federal, disponíveis sob licença MIT. As alíquotas modais de ICMS são as vigentes por estado em 2026. As tabelas do Simples Nacional seguem a **Lei Complementar 123/2006** com as atualizações da LC 155/2016.

> **Aviso:** Os cálculos têm caráter estimativo e educacional. Para fins de planejamento tributário oficial, consulte um contador habilitado pelo CRC.

---

## Roadmap

- [ ] Botão de feedback / reportar erro no dashboard
- [ ] Suporte ao Imposto Seletivo (IS) por categoria de produto
- [ ] Comparativo de localização — qual estado tem menor carga pós-reforma
- [ ] Export dos cálculos em PDF
- [ ] API pública com autenticação por chave de API
- [ ] Histórico de entregas no painel de webhooks

---

## Contribuindo

Pull requests são bem-vindos. Para mudanças significativas, abra uma issue primeiro para discutir o que você gostaria de alterar.

---

## Licença

MIT — veja [LICENSE](./LICENSE) para detalhes.

As alíquotas e tabelas tributárias utilizadas são de domínio público (fonte: Receita Federal do Brasil / Portaria Cotec).

---

<div align="center">
  <strong>Aliq.</strong> — Feito para ajudar empresas brasileiras a entenderem a maior reforma tributária em 50 anos.<br><br>
  <a href="https://aliq.superasys.com.br"><strong>aliq.superasys.com.br</strong></a>
</div>
