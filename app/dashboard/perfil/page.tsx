'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, LogOut, User, MapPin, Briefcase, Hash } from 'lucide-react';
import { formatCNPJ } from '@/lib/utils';

interface AliqUser {
  cnpj: string; nome: string; email: string; regime: string | null;
  uf: string | null; municipio: string | null; cnae: string | null;
  razao_social: string | null; nome_fantasia: string | null;
}

const REGIME_LABELS: Record<string, string> = {
  simples: 'Simples Nacional', mei: 'MEI',
  lucro_presumido: 'Lucro Presumido', lucro_real: 'Lucro Real',
};

export default function PerfilPage() {
  const router = useRouter();
  const [user, setUser] = useState<AliqUser | null>(null);

  useEffect(() => {
    fetch('/api/me')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.user) setUser(d.user); })
      .catch(() => void 0);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' }).catch(() => void 0);
    router.push('/');
  };

  if (!user) return null;

  return (
    <div className="px-5 lg:px-8 py-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold mb-1" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Perfil</h1>
        <p className="text-sm" style={{ color: 'var(--color-muted)' }}>Dados da sua empresa e conta</p>
      </div>

      {/* Avatar + name */}
      <div className="rounded-2xl p-5 flex items-center gap-4 mb-4"
        style={{ background: 'linear-gradient(130deg, var(--color-cobalt) 0%, #1a3fa0 100%)', boxShadow: '0 6px 20px rgba(21,80,200,0.2)' }}>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(255,255,255,0.15)' }}>
          <User size={24} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="font-extrabold text-lg text-white truncate" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
            {user.nome}
          </p>
          <p className="text-sm truncate" style={{ color: 'rgba(255,255,255,0.65)' }}>{user.email}</p>
        </div>
      </div>

      {/* Company info */}
      <div className="rounded-2xl overflow-hidden mb-4"
        style={{ background: 'white', border: '1px solid var(--color-line)', boxShadow: '0 1px 4px rgba(7,29,63,0.05)' }}>
        <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid var(--color-line)' }}>
          <Building2 size={15} style={{ color: 'var(--color-cobalt)' }} />
          <span className="text-sm font-bold" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>Empresa</span>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--color-line)' }}>
          {[
            { icon: Hash, label: 'CNPJ', value: formatCNPJ(user.cnpj) },
            { icon: Building2, label: 'Razão social', value: user.razao_social },
            ...(user.nome_fantasia ? [{ icon: Building2, label: 'Nome fantasia', value: user.nome_fantasia }] : []),
            { icon: Briefcase, label: 'Regime tributário', value: REGIME_LABELS[user.regime ?? ''] ?? user.regime ?? '—' },
            { icon: MapPin, label: 'Localização', value: `${user.municipio} · ${user.uf}` },
            { icon: Briefcase, label: 'Atividade (CNAE)', value: user.cnae },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-4 px-5 py-3.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: 'var(--color-cobalt-light)' }}>
                <Icon size={13} style={{ color: 'var(--color-cobalt)' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs" style={{ color: 'var(--color-muted)' }}>{label}</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--color-ink)' }}>{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legal note */}
      <div className="rounded-xl p-4 mb-4" style={{ background: 'var(--color-gold-light)', border: '1px solid #fde68a' }}>
        <p className="text-xs leading-relaxed" style={{ color: '#92400e' }}>
          <strong>Aviso legal:</strong> Os cálculos do Aliq são baseados nos repositórios públicos da
          Receita Federal (Portaria Cotec 342) e têm caráter apenas informativo. A publicação do
          código pela Receita não implica suporte nem efeito vinculante. Consulte seu contador.
        </p>
      </div>

      {/* Logout */}
      <button onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold transition-all hover:brightness-95 active:scale-[0.98]"
        style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid #fecaca', fontFamily: 'var(--font-heading, sans-serif)' }}>
        <LogOut size={16} /> Sair da conta
      </button>
    </div>
  );
}
