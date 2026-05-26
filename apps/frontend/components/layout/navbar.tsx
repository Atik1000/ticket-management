'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut, Moon, Sun, LayoutGrid } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { NotificationBell } from './notification-bell';
import { useTheme } from '../../lib/store/theme';
import { useMe } from '../../lib/hooks/queries';
import { auth, tokens } from '../../lib/api';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me } = useMe();
  const theme = useTheme((s) => s.theme);
  const toggle = useTheme((s) => s.toggle);

  async function logout() {
    try {
      await auth.logout();
    } catch {}
    tokens.clear();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-white">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <span>Ticket Board</span>
        </Link>

        <nav className="hidden gap-1 md:flex">
          <NavLink href="/dashboard" active={pathname === '/dashboard'}>Boards</NavLink>
          <NavLink href="/settings" active={pathname?.startsWith('/settings')}>Settings</NavLink>
          {me?.role === 'ADMIN' && (
            <NavLink href="/admin" active={pathname?.startsWith('/admin')}>Admin</NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <NotificationBell />
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {me && (
            <div className="flex items-center gap-2 pl-2">
              <Avatar
                name={me.profile?.displayName ?? me.username ?? me.email}
                src={me.profile?.avatarUrl}
                size="sm"
              />
              <span className="hidden text-sm font-medium md:inline">
                {me.profile?.displayName ?? me.username ?? me.email}
              </span>
            </div>
          )}
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Logout">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={
        'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ' +
        (active
          ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800')
      }
    >
      {children}
    </Link>
  );
}
