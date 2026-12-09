'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Calculator, History, User, LogOut, ChevronRight } from 'lucide-react';

const NAV = [
  { href: '/dashboard',             icon: LayoutDashboard, label: 'Visão Geral' },
  { href: '/dashboard/calculadora', icon: Calculator,       label: 'Calculadora' },
  { href: '/dashboard/historico',   icon: History,          label: 'Histórico'   },
  { href: '/dashboard/perfil',      icon: User,             label: 'Perfil'      },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<{ nome: string; razao_social: string | null; regime: string | null } | null>(null);

  useEffect(() => {
    fetch('/api/me')
      .then(res => {
        if (!res.ok) { router.replace('/entrar'); return null; }
        return res.json();
      })
      .then(data => { if (data?.user) setUser(data.user); })
      .catch(() => router.replace('/entrar'));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' }).catch(() => void 0);
    router.push('/');
  };

  if (!user) return (
    <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--color-page)' }}>
      <span className="w-6 h-6 border-2 border-cobalt/30 border-t-cobalt rounded-full animate-spin"
        style={{ borderColor: 'var(--color-line)', borderTopColor: 'var(--color-cobalt)' }} />
    </div>
  );

  return (
    <div className="min-h-dvh flex" style={{ background: 'var(--color-page)', fontFamily: 'var(--font-body, sans-serif)' }}>

      {/* ── Sidebar (desktop) ──────────────────────────────────────────────── */}
      <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 fixed top-0 left-0 h-dvh"
        style={{ background: 'var(--color-midnight)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>

        {/* Logo */}
        <div className="px-6 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <span className="text-xl font-extrabold text-white" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
            Aliq<span style={{ color: 'var(--color-gold)' }}>.</span>
          </span>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = href === '/dashboard' ? path === href : path.startsWith(href);
            return (
              <Link key={href} href={href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group"
                style={{
                  background: active ? 'rgba(255,255,255,0.1)' : 'transparent',
                  color: active ? 'white' : 'rgba(255,255,255,0.5)',
                }}>
                <Icon size={17} />
                {label}
                {active && <ChevronRight size={14} className="ml-auto opacity-50" />}
              </Link>
            );
          })}
        </nav>

        {/* User + logout */}
        <div className="px-3 pb-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="px-3 py-2.5 mb-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <p className="text-xs font-semibold text-white truncate" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
              {user.nome}
            </p>
            <p className="text-xs truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>
              {user.regime === 'simples' ? 'Simples Nacional'
                : user.regime === 'mei' ? 'MEI'
                : user.regime === 'lucro_presumido' ? 'Lucro Presumido'
                : 'Lucro Real'}
            </p>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-colors hover:bg-white/5"
            style={{ color: 'rgba(255,255,255,0.4)' }}>
            <LogOut size={14} /> Sair
          </button>
        </div>
      </aside>

      {/* ── Main content ───────────────────────────────────────────────────── */}
      <main className="flex-1 lg:ml-60 pb-20 lg:pb-0 min-w-0">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center justify-between px-5 py-4 sticky top-0 z-10"
          style={{ background: 'var(--color-midnight)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <span className="text-lg font-extrabold text-white" style={{ fontFamily: 'var(--font-heading, sans-serif)' }}>
            Aliq<span style={{ color: 'var(--color-gold)' }}>.</span>
          </span>
          <div className="text-right">
            <p className="text-xs font-semibold text-white leading-tight truncate max-w-[160px]">{user.nome}</p>
            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
              {user.regime === 'simples' ? 'Simples Nacional' : user.regime === 'mei' ? 'MEI' : 'Lucro Presumido'}
            </p>
          </div>
        </div>

        {children}
      </main>

      {/* ── Bottom nav (mobile) ────────────────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 flex"
        style={{ background: 'var(--color-midnight)', borderTop: '1px solid rgba(255,255,255,0.08)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = href === '/dashboard' ? path === href : path.startsWith(href);
          return (
            <Link key={href} href={href}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-3 transition-all"
              style={{ color: active ? 'var(--color-gold)' : 'rgba(255,255,255,0.4)' }}>
              <Icon size={20} />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
