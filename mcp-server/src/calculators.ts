export type Regime = 'simples' | 'mei' | 'lucro_presumido' | 'lucro_real';
export type OperationType = 'mercadorias' | 'servicos' | 'misto';
export type Anexo = 'I' | 'II' | 'III' | 'IV' | 'V';

export const ICMS_BY_STATE: Record<string, number> = {
  AC: 19, AL: 19, AP: 18, AM: 20, BA: 19, CE: 20, DF: 20, ES: 17,
  GO: 19, MA: 22, MT: 17, MS: 17, MG: 18, PA: 19, PB: 18, PR: 19.5,
  PE: 20.5, PI: 21, RJ: 22, RN: 18, RS: 17.5, RO: 19.5, RR: 20,
  SC: 17, SP: 18, SE: 19, TO: 20,
};

const SIMPLES_ALIQ: Record<Anexo, number> = {
  I: 19.00, II: 19.00, III: 22.90, IV: 21.00, V: 30.50,
};

const CBS_FULL = 8.8;
const IBS_FULL = 16.95 + 0.75; // 17.70%

export interface TaxBreakdown {
  label: string;
  pis_cofins: number;
  icms_iss: number;
  cbs: number;
  ibs: number;
  outros: number;
  total: number;
  effective_rate: number;
}

export interface CalculatorResult {
  current: TaxBreakdown;
  transition2027: TaxBreakdown;
  reform2033: TaxBreakdown;
  deltaAbsolute: number;
  deltaPercent: number;
  faturamento: number;
}

export interface CalculatorInput {
  faturamento: number;
  regime: Regime;
  operationType: OperationType;
  estado: string;
  anexo?: Anexo;
  mixRatio?: number;
}

function getGoodsRatio(type: OperationType, mix = 0.5): number {
  if (type === 'mercadorias') return 1;
  if (type === 'servicos') return 0;
  return mix;
}

export function calculate(input: CalculatorInput): CalculatorResult {
  const { faturamento, regime, operationType, estado, anexo = 'I', mixRatio = 0.5 } = input;
  const goodsRatio = getGoodsRatio(operationType, mixRatio);
  const servicesRatio = 1 - goodsRatio;
  const icmsRate = ICMS_BY_STATE[estado] ?? 18;
  const issRate = 2.0;

  let current: TaxBreakdown;
  if (regime === 'mei') {
    const das = faturamento * 0.05;
    current = { label: 'MEI (DAS)', pis_cofins: 0, icms_iss: das, cbs: 0, ibs: 0, outros: 0, total: das, effective_rate: 5 };
  } else if (regime === 'simples') {
    const aliq = SIMPLES_ALIQ[anexo] / 100;
    const das = faturamento * aliq;
    current = { label: 'Simples Nacional (DAS)', pis_cofins: 0, icms_iss: das, cbs: 0, ibs: 0, outros: 0, total: das, effective_rate: aliq * 100 };
  } else {
    const pis = faturamento * 0.0065;
    const cofins = faturamento * 0.03;
    const icms = faturamento * goodsRatio * (icmsRate / 100);
    const iss = faturamento * servicesRatio * (issRate / 100);
    const total = pis + cofins + icms + iss;
    current = { label: 'Lucro Presumido', pis_cofins: pis + cofins, icms_iss: icms + iss, cbs: 0, ibs: 0, outros: 0, total, effective_rate: (total / faturamento) * 100 };
  }

  let transition2027: TaxBreakdown;
  if (regime === 'simples' || regime === 'mei') {
    transition2027 = { ...current, label: '2027 (Transição)' };
  } else {
    const pis_cof_reduced = faturamento * (0.0065 * 0.9 + 0.03 * 0.9);
    const icms_reduced = faturamento * goodsRatio * ((icmsRate * 0.9) / 100);
    const iss_reduced = faturamento * servicesRatio * ((issRate * 0.9) / 100);
    const cbs_partial = faturamento * 0.0165;
    const ibs_partial = faturamento * 0.005;
    const total = pis_cof_reduced + icms_reduced + iss_reduced + cbs_partial + ibs_partial;
    transition2027 = { label: '2027 (Transição)', pis_cofins: pis_cof_reduced, icms_iss: icms_reduced + iss_reduced, cbs: cbs_partial, ibs: ibs_partial, outros: 0, total, effective_rate: (total / faturamento) * 100 };
  }

  let reform2033: TaxBreakdown;
  if (regime === 'simples') {
    const cbsSimples = faturamento * (CBS_FULL * 0.3) / 100;
    const ibsSimples = faturamento * (IBS_FULL * 0.3) / 100;
    const total = current.total * 0.85 + cbsSimples + ibsSimples;
    reform2033 = { label: '2033 (Reforma Plena)', pis_cofins: 0, icms_iss: 0, cbs: cbsSimples, ibs: ibsSimples, outros: current.total * 0.85, total, effective_rate: (total / faturamento) * 100 };
  } else if (regime === 'mei') {
    const total = current.total * 0.95;
    reform2033 = { ...current, label: '2033 (Reforma Plena)', total, effective_rate: current.effective_rate * 0.95 };
  } else {
    const cbs = faturamento * (CBS_FULL / 100);
    const ibs = faturamento * (IBS_FULL / 100);
    const total = cbs + ibs;
    reform2033 = { label: '2033 (Reforma Plena)', pis_cofins: 0, icms_iss: 0, cbs, ibs, outros: 0, total, effective_rate: (total / faturamento) * 100 };
  }

  const deltaAbsolute = reform2033.total - current.total;
  const deltaPercent = ((reform2033.total - current.total) / current.total) * 100;
  return { current, transition2027, reform2033, deltaAbsolute, deltaPercent, faturamento };
}

export const ESTADOS = [
  { uf: 'AC', nome: 'Acre' }, { uf: 'AL', nome: 'Alagoas' }, { uf: 'AP', nome: 'Amapá' },
  { uf: 'AM', nome: 'Amazonas' }, { uf: 'BA', nome: 'Bahia' }, { uf: 'CE', nome: 'Ceará' },
  { uf: 'DF', nome: 'Distrito Federal' }, { uf: 'ES', nome: 'Espírito Santo' },
  { uf: 'GO', nome: 'Goiás' }, { uf: 'MA', nome: 'Maranhão' }, { uf: 'MT', nome: 'Mato Grosso' },
  { uf: 'MS', nome: 'Mato Grosso do Sul' }, { uf: 'MG', nome: 'Minas Gerais' },
  { uf: 'PA', nome: 'Pará' }, { uf: 'PB', nome: 'Paraíba' }, { uf: 'PR', nome: 'Paraná' },
  { uf: 'PE', nome: 'Pernambuco' }, { uf: 'PI', nome: 'Piauí' },
  { uf: 'RJ', nome: 'Rio de Janeiro' }, { uf: 'RN', nome: 'Rio Grande do Norte' },
  { uf: 'RS', nome: 'Rio Grande do Sul' }, { uf: 'RO', nome: 'Rondônia' },
  { uf: 'RR', nome: 'Roraima' }, { uf: 'SC', nome: 'Santa Catarina' },
  { uf: 'SP', nome: 'São Paulo' }, { uf: 'SE', nome: 'Sergipe' }, { uf: 'TO', nome: 'Tocantins' },
];
