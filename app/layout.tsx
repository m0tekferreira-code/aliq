import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, DM_Mono } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-heading',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600'],
  display: 'swap',
});

const dmMono = DM_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Aliq — Calculadora da Reforma Tributária 2027',
  description: 'Calcule o impacto real da Reforma Tributária no seu negócio. CBS, IBS e Imposto Seletivo com dados oficiais da Receita Federal.',
  keywords: ['reforma tributária', 'CBS', 'IBS', 'imposto seletivo', 'calculadora', '2027'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#071d3f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${jakarta.variable} ${dmSans.variable} ${dmMono.variable} h-full`}>
      <body className="min-h-dvh" style={{ fontFamily: 'var(--font-body)' }}>
        {children}
      </body>
    </html>
  );
}
