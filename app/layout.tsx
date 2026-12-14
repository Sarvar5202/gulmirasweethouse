import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import './globals.css';
import { Hydrated } from '@/components/Hydrated';

const cormorant = Cormorant_Garamond({
  subsets: ['latin', 'cyrillic'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap'
});
const manrope = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'Gulmira Sweet House — uy tortlari, bento, chizkeyk, minitart', template: '%s — Gulmira Sweet House' },
  description: 'Gulmira Sweet House: Snikers tort, Chocoboom, chizkeyk, mevali tortlar, minitartlar va xohlagan dizayndagi bento tortlar. Telegram orqali tez buyurtma.',
  openGraph: { title: 'Gulmira Sweet House', description: 'Har bir bayramga shohona tort. 15+ xil tortlar va shirinliklar.', images: ['/img/logo.png'], locale: 'uz_UZ', type: 'website' }
};

export const viewport: Viewport = { themeColor: '#0b0a08', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className={`${cormorant.variable} ${manrope.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <Hydrated />
      </body>
    </html>
  );
}
