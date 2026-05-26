'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokens } from '../../lib/api';
import { Navbar } from './navbar';
import { ShortcutsHelp } from './shortcuts-help';
import { PageLoader } from '../ui/spinner';
import { useMe } from '../../lib/hooks/queries';
import { useGlobalShortcuts } from '../../lib/hooks/use-shortcuts';

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isLoading, error } = useMe();
  useGlobalShortcuts();

  useEffect(() => {
    if (!tokens.access) router.replace('/login');
  }, [router]);

  if (!tokens.access) return null;
  if (isLoading) return <PageLoader />;
  if (error) {
    tokens.clear();
    router.replace('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <main>{children}</main>
      <ShortcutsHelp />
    </div>
  );
}
