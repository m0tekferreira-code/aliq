import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ cnpj: string }> }
) {
  const { cnpj } = await params;
  const digits = cnpj.replace(/\D/g, '');

  if (digits.length !== 14) {
    return NextResponse.json({ message: 'CNPJ deve ter 14 dígitos' }, { status: 400 });
  }

  try {
    const res = await fetch(`https://publica.cnpj.ws/cnpj/${digits}`, {
      headers: { 'Accept': 'application/json', 'User-Agent': 'aliq-app/1.0' },
      next: { revalidate: 3600 },
    });

    if (res.status === 404) {
      return NextResponse.json({ message: 'CNPJ não encontrado' }, { status: 404 });
    }
    if (res.status === 429) {
      return NextResponse.json({ message: 'Muitas tentativas. Aguarde alguns segundos.' }, { status: 429 });
    }
    if (!res.ok) {
      return NextResponse.json({ message: 'Erro ao consultar CNPJ' }, { status: res.status });
    }

    const data = await res.json();

    // publica.cnpj.ws retorna estrutura aninhada; normalizamos para o formato
    // plano (CNPJData) que o frontend consome.
    const estab = data.estabelecimento ?? {};
    const situacao: string = estab.situacao_cadastral ?? '';

    if (situacao.toUpperCase() !== 'ATIVA') {
      return NextResponse.json(
        { message: `CNPJ com situação "${situacao || 'desconhecida'}". Apenas empresas ativas são aceitas.` },
        { status: 422 }
      );
    }

    const atividade = estab.atividade_principal ?? {};
    const normalized = {
      razao_social:          data.razao_social ?? '',
      nome_fantasia:         estab.nome_fantasia || null,
      cnae_fiscal:           Number(String(atividade.id ?? '').replace(/\D/g, '')) || 0,
      cnae_fiscal_descricao: atividade.descricao ?? '',
      logradouro:            [estab.tipo_logradouro, estab.logradouro].filter(Boolean).join(' '),
      numero:                estab.numero ?? '',
      complemento:           estab.complemento ?? '',
      bairro:                estab.bairro ?? '',
      municipio:             estab.cidade?.nome ?? '',
      uf:                    estab.estado?.sigla ?? '',
      cep:                   estab.cep ?? '',
      situacao_cadastral:    situacao,
      porte:                 data.porte?.descricao ?? '',
      natureza_juridica:     data.natureza_juridica ? { descricao: data.natureza_juridica.descricao } : null,
      simples: data.simples
        ? {
            simples:               data.simples.simples ?? null,
            data_opcao_simples:    data.simples.data_opcao_simples ?? null,
            data_exclusao_simples: data.simples.data_exclusao_simples ?? null,
          }
        : null,
      mei: data.simples ? { mei: data.simples.mei ?? null } : null,
    };

    return NextResponse.json(normalized);
  } catch {
    return NextResponse.json({ message: 'Falha na conexão com o serviço de CNPJ' }, { status: 503 });
  }
}
