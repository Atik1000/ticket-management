import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '../components/layout/providers';
import { PwaInstallBanner, PwaRegister } from '../components/layout/pwa';

export const metadata: Metadata = {
  title: 'Ticket Board',
  description: 'Collaborative Kanban-style task management.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  appleWebApp: { capable: true, title: 'Ticket Board', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#6366f1',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
        <PwaRegister />
        <PwaInstallBanner />
      </body>
    </html>
  );
}
