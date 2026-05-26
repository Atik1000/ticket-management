import { WifiOff } from 'lucide-react';
import Link from 'next/link';

export const metadata = { title: 'Offline · Ticket Board' };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <WifiOff className="h-12 w-12 text-slate-400" />
      <h1 className="mt-4 text-2xl font-bold">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        Ticket Board needs an internet connection to sync with your team. Reconnect and reload.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Try again
      </Link>
    </main>
  );
}
