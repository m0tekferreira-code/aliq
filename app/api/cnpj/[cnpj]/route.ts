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

    if (data.situacao_cadastral !== 'ATIVA') {
      return NextResponse.json(
        { message: `CNPJ com situação "${data.situacao_cadastral}". Apenas empresas ativas são aceitas.` },
        { status: 422 }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ message: 'Falha na conexão com o serviço de CNPJ' }, { status: 503 });
  }
}
