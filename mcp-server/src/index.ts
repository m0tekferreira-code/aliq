import express, { type Request, type Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { calculate, ICMS_BY_STATE, ESTADOS, type Regime, type OperationType, type Anexo } from './calculators.js';

const PORT = Number(process.env.PORT) || 3021;

const app = express();
app.use(express.json());

function fmt(n: number) {
  return `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtPct(n: number) {
  return `${n.toFixed(2)}%`;
}

function buildServer(): McpServer {
  const server = new McpServer({ name: 'aliq-tributario', version: '1.0.0' });

  // ── Tool 1: calcular_reforma_tributaria ──────────────────────────────────
  server.tool(
    'calcular_reforma_tributaria',
    `Calcula o impacto da Reforma Tributária 2027 (IVA Dual) para uma empresa brasileira.
Retorna a carga tributária comparada em 3 cenários:
  1. Hoje — regime atual (PIS, COFINS, ICMS, ISS, DAS)
  2. Transição 2027 — incidência dual (impostos antigos reduzidos + CBS/IBS parciais)
  3. Reforma plena 2033 — CBS 8,8% + IBS 17,7% (alíquotas de referência da Portaria Cotec 342)
Fonte: repositórios oficiais da Receita Federal (MIT).`,
    {
      faturamento: z.number().positive()
        .describe('Faturamento anual bruto em reais (ex: 1800000 para R$ 1,8 mi)'),
      regime: z.enum(['lucro_presumido', 'lucro_real', 'simples', 'mei'])
        .describe('Regime tributário da empresa'),
      estado: z.string().min(2).max(2)
        .describe('UF do estado em maiúsculas (ex: SP, RJ, MG, RS)'),
      tipo_operacao: z.enum(['mercadorias', 'servicos', 'misto'])
        .describe('Tipo de operação principal da empresa'),
      anexo_simples: z.enum(['I', 'II', 'III', 'IV', 'V']).optional()
        .describe('Anexo do Simples Nacional — obrigatório quando regime=simples. I=Comércio, II=Indústria, III/IV/V=Serviços'),
      mix_ratio: z.number().min(0).max(1).optional()
        .describe('Fração do faturamento em mercadorias (0.0=só serviços, 1.0=só mercadorias). Usar apenas quando tipo_operacao=misto'),
    },
    async ({ faturamento, regime, estado, tipo_operacao, anexo_simples, mix_ratio }) => {
      const r = calculate({
        faturamento,
        regime: regime as Regime,
        operationType: tipo_operacao as OperationType,
        estado: estado.toUpperCase(),
        anexo: anexo_simples as Anexo | undefined,
        mixRatio: mix_ratio ?? 0.5,
      });

      const tendencia =
        r.deltaPercent > 1 ? 'AUMENTO' :
        r.deltaPercent < -1 ? 'REDUCAO' : 'NEUTRO';

      const resultado = {
        empresa: {
          faturamento_anual: fmt(faturamento),
          regime,
          estado: estado.toUpperCase(),
          tipo_operacao,
        },
        cenarios: {
          hoje: {
            carga_total: fmt(r.current.total),
            aliquota_efetiva: fmtPct(r.current.effective_rate),
            composicao: {
              pis_cofins: fmt(r.current.pis_cofins),
              icms_iss: fmt(r.current.icms_iss),
            },
          },
          transicao_2027: {
            carga_total: fmt(r.transition2027.total),
            aliquota_efetiva: fmtPct(r.transition2027.effective_rate),
            composicao: {
              pis_cofins_reduzido: fmt(r.transition2027.pis_cofins),
              icms_iss_reduzido: fmt(r.transition2027.icms_iss),
              cbs_parcial: fmt(r.transition2027.cbs),
              ibs_parcial: fmt(r.transition2027.ibs),
            },
          },
          reforma_plena_2033: {
            carga_total: fmt(r.reform2033.total),
            aliquota_efetiva: fmtPct(r.reform2033.effective_rate),
            composicao: {
              cbs_8_8pct: fmt(r.reform2033.cbs),
              ibs_17_7pct: fmt(r.reform2033.ibs),
            },
          },
        },
        impacto: {
          variacao_absoluta: fmt(Math.abs(r.deltaAbsolute)),
          variacao_percentual: `${r.deltaPercent > 0 ? '+' : ''}${r.deltaPercent.toFixed(1)}%`,
          tendencia,
          resumo: `Com a reforma plena em 2033, a carga tributária ${
            tendencia === 'AUMENTO' ? `aumenta ${r.deltaPercent.toFixed(1)}% (${fmt(r.deltaAbsolute)} a mais por ano)` :
            tendencia === 'REDUCAO' ? `reduz ${Math.abs(r.deltaPercent).toFixed(1)}% (${fmt(Math.abs(r.deltaAbsolute))} a menos por ano)` :
            'permanece praticamente igual'
          }.`,
        },
      };

      return { content: [{ type: 'text' as const, text: JSON.stringify(resultado, null, 2) }] };
    },
  );

  // ── Tool 2: listar_aliquotas_icms ────────────────────────────────────────
  server.tool(
    'listar_aliquotas_icms',
    'Lista as alíquotas modais de ICMS de todos os 27 estados brasileiros, do menor para o maior. Útil para análise de localização e planejamento tributário regional.',
    {},
    async () => {
      const lista = ESTADOS
        .map(({ uf, nome }) => ({ uf, nome, icms: `${ICMS_BY_STATE[uf]}%` }))
        .sort((a, b) => (ICMS_BY_STATE[a.uf] ?? 0) - (ICMS_BY_STATE[b.uf] ?? 0));

      return { content: [{ type: 'text' as const, text: JSON.stringify(lista, null, 2) }] };
    },
  );

  // ── Tool 3: comparar_regimes ─────────────────────────────────────────────
  server.tool(
    'comparar_regimes_tributarios',
    'Compara o impacto da Reforma Tributária 2033 entre os principais regimes tributários (Lucro Presumido, Lucro Real, Simples Nacional) para o mesmo faturamento. Ajuda a identificar qual regime é mais vantajoso pós-reforma.',
    {
      faturamento: z.number().positive()
        .describe('Faturamento anual bruto em reais'),
      estado: z.string().min(2).max(2)
        .describe('UF do estado (ex: SP)'),
      tipo_operacao: z.enum(['mercadorias', 'servicos', 'misto'])
        .describe('Tipo de operação'),
    },
    async ({ faturamento, estado, tipo_operacao }) => {
      const uf = estado.toUpperCase();
      const cenarios: Array<{ regime: Regime; label: string; anexo?: Anexo }> = [
        { regime: 'lucro_presumido', label: 'Lucro Presumido' },
        { regime: 'lucro_real',      label: 'Lucro Real' },
        { regime: 'simples', label: 'Simples — Comércio (Anexo I)',    anexo: 'I' },
        { regime: 'simples', label: 'Simples — Indústria (Anexo II)',  anexo: 'II' },
        { regime: 'simples', label: 'Simples — Serviços (Anexo III)',  anexo: 'III' },
      ];

      const comparativo = cenarios.map(({ regime, label, anexo }) => {
        const r = calculate({ faturamento, regime, operationType: tipo_operacao as OperationType, estado: uf, anexo });
        return {
          regime: label,
          hoje:         { total: fmt(r.current.total),     aliquota: fmtPct(r.current.effective_rate) },
          reforma_2033: { total: fmt(r.reform2033.total),  aliquota: fmtPct(r.reform2033.effective_rate) },
          impacto: `${r.deltaPercent > 0 ? '+' : ''}${r.deltaPercent.toFixed(1)}%`,
          _sort_key: r.reform2033.total,
        };
      });

      comparativo.sort((a, b) => a._sort_key - b._sort_key);
      const resultado = comparativo.map(({ _sort_key: _, ...rest }) => rest);

      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({
            parametros: {
              faturamento: fmt(faturamento),
              estado: uf,
              tipo_operacao,
            },
            comparativo_ordenado_por_menor_carga_2033: resultado,
            recomendacao: `Para ${fmt(faturamento)} em ${uf}, o regime com menor carga pós-reforma é: ${resultado[0]?.regime}`,
          }, null, 2),
        }],
      };
    },
  );

  return server;
}

// ── HTTP routes ──────────────────────────────────────────────────────────────
// Stateless: cada POST cria um par server+transport independente
app.post('/mcp', async (req: Request, res: Response) => {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  const server = buildServer();
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'aliq-mcp', version: '1.0.0', tools: 3 });
});

app.listen(PORT, () => {
  console.log(`Aliq MCP Server: porta ${PORT}`);
  console.log(`Endpoint: POST http://localhost:${PORT}/mcp`);
});
