export interface CNPJData {
  razao_social: string;
  nome_fantasia: string | null;
  cnae_fiscal: number;
  cnae_fiscal_descricao: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  municipio: string;
  uf: string;
  cep: string;
  situacao_cadastral: string;
  porte: string;
  natureza_juridica: { descricao: string } | null;
  simples: {
    simples: 'Sim' | 'Não' | null;
    data_opcao_simples: string | null;
    data_exclusao_simples: string | null;
  } | null;
  mei: { mei: 'Sim' | 'Não' | null } | null;
}

export type RegimeTributario = 'simples' | 'mei' | 'lucro_presumido' | 'lucro_real';

export function inferRegime(data: CNPJData): RegimeTributario {
  if (data.mei?.mei === 'Sim') return 'mei';
  if (data.simples?.simples === 'Sim') return 'simples';
  return 'lucro_presumido';
}

export function getDisplayName(data: CNPJData): string {
  return data.nome_fantasia || data.razao_social;
}

export async function fetchCNPJ(cnpj: string): Promise<CNPJData> {
  const digits = cnpj.replace(/\D/g, '');
  const res = await fetch(`/api/cnpj/${digits}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'CNPJ não encontrado ou inativo');
  }
  return res.json();
}
