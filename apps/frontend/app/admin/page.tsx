'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight, Layers, MessageSquare, Paperclip, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/app-shell';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { StatCard } from '../../components/dashboard/stat-card';
import { PageLoader } from '../../components/ui/spinner';
import {
  useAdminBoards,
  useAdminDeleteUser,
  useAdminSetRole,
  useAdminStats,
  useAdminUsers,
  useMe,
} from '../../lib/hooks/queries';
import type { SystemRole } from '../../lib/types';

const PAGE_SIZE = 20;

export default function AdminPage() {
  return (
    <AppShell>
      <Admin />
    </AppShell>
  );
}

function Admin() {
  const { data: me, isLoading: meLoading } = useMe();

  if (meLoading) return <PageLoader />;
  if (me?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-slate-400" />
        <h1 className="mt-4 text-2xl font-bold">Admins only</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your account doesn&apos;t have permission to view this page.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">
          ← Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
        <p className="mt-1 text-sm text-slate-500">System-wide overview and user management.</p>
      </header>

      <AdminStatsBlock />
      <UsersTable />
      <BoardsTable />
    </div>
  );
}

function AdminStatsBlock() {
  const { data: stats } = useAdminStats();
  return (
    <section className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
      <StatCard icon={Users}        label="Users"         value={stats?.users ?? 0}         tone="brand" />
      <StatCard icon={Layers}       label="Boards"        value={stats?.boards ?? 0}        tone="blue" />
      <StatCard icon={Layers}       label="Tasks"         value={stats?.tasks ?? 0}         tone="amber" />
      <StatCard icon={MessageSquare} label="Comments"     value={stats?.comments ?? 0}      tone="emerald" />
      <StatCard icon={Paperclip}    label="Attachments"   value={stats?.attachments ?? 0}   tone="rose" />
      <StatCard icon={ShieldCheck}  label="Notifications" value={stats?.notifications ?? 0} tone="brand" />
    </section>
  );
}

function UsersTable() {
  const [q, setQ] = useState('');
  const [skip, setSkip] = useState(0);
  const { data: me } = useMe();
  const { data, isFetching } = useAdminUsers(q, skip, PAGE_SIZE);
  const setRole = useAdminSetRole();
  const remove = useAdminDeleteUser();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const page = Math.floor(skip / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="mt-10">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Users · {total}</h2>
        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSkip(0);
            }}
            placeholder="Search by email or username"
            className="pl-9"
          />
        </div>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Boards</th>
              <th className="px-4 py-3">Tasks</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((u) => {
              const isMe = u.id === me?.id;
              return (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={u.profile?.displayName ?? u.username ?? u.email}
                        src={u.profile?.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <p className="font-medium">{u.profile?.displayName ?? u.username ?? u.email}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={u.role}
                      disabled={isMe}
                      onChange={(e) =>
                        setRole.mutate({ id: u.id, role: e.target.value as SystemRole })
                      }
                      className="h-8 w-32 text-xs"
                    >
                      <option value="MEMBER">MEMBER</option>
                      <option value="ADMIN">ADMIN</option>
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {format(new Date(u.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-4 py-3 text-xs">{u._count.boardMemberships}</td>
                  <td className="px-4 py-3 text-xs">{u._count.assignedTasks}</td>
                  <td className="px-4 py-3 text-right">
                    {isMe ? (
                      <Badge tone="slate">you</Badge>
                    ) : (
                      <button
                        onClick={() => {
                          if (confirm(`Delete ${u.email}? This cannot be undone.`)) {
                            remove.mutate(u.id);
                          }
                        }}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        aria-label="Delete user"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                  {isFetching ? 'Loading…' : 'No users match.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pager page={page} pages={pages} onPrev={() => setSkip(Math.max(0, skip - PAGE_SIZE))} onNext={() => setSkip(skip + PAGE_SIZE)} disabledPrev={page <= 1} disabledNext={page >= pages} />
    </section>
  );
}

function BoardsTable() {
  const [skip, setSkip] = useState(0);
  const { data } = useAdminBoards(skip, PAGE_SIZE);
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const page = Math.floor(skip / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="mt-10">
      <h2 className="mb-3 text-lg font-semibold">Boards · {total}</h2>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50">
            <tr>
              <th className="px-4 py-3">Board</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Members</th>
              <th className="px-4 py-3">Tasks</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <Link href={`/boards/${b.id}`} className="flex items-center gap-2 font-medium text-slate-800 hover:text-brand dark:text-slate-200">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: b.color ?? '#6366f1' }} />
                    {b.name}
                  </Link>
                  {b.description && <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{b.description}</p>}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{b.owner.username ?? b.owner.email}</td>
                <td className="px-4 py-3 text-xs">{b._count.members}</td>
                <td className="px-4 py-3 text-xs">{b._count.tasks}</td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {format(new Date(b.createdAt), 'MMM d, yyyy')}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                  No boards yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onPrev={() => setSkip(Math.max(0, skip - PAGE_SIZE))} onNext={() => setSkip(skip + PAGE_SIZE)} disabledPrev={page <= 1} disabledNext={page >= pages} />
    </section>
  );
}

function Pager({
  page,
  pages,
  onPrev,
  onNext,
  disabledPrev,
  disabledNext,
}: {
  page: number;
  pages: number;
  onPrev: () => void;
  onNext: () => void;
  disabledPrev: boolean;
  disabledNext: boolean;
}) {
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-xs text-slate-500">
      <span>Page {page} of {pages}</span>
      <Button variant="outline" size="sm" onClick={onPrev} disabled={disabledPrev}>
        <ChevronLeft className="h-3.5 w-3.5" />
      </Button>
      <Button variant="outline" size="sm" onClick={onNext} disabled={disabledNext}>
        <ChevronRight className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
