'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock3, Layers, Plus, TrendingUp } from 'lucide-react';
import { AppShell } from '../../components/layout/app-shell';
import { Button } from '../../components/ui/button';
import { Input, Label, Textarea } from '../../components/ui/input';
import { Modal } from '../../components/ui/modal';
import { AvatarStack } from '../../components/ui/avatar';
import { PageLoader } from '../../components/ui/spinner';
import { StatCard } from '../../components/dashboard/stat-card';
import { CompletionTrend, StatusDonut, StatusLegend } from '../../components/dashboard/charts';
import { DueSoonList } from '../../components/dashboard/due-soon-list';
import { useBoards, useCreateBoard, useMe, useMyStats } from '../../lib/hooks/queries';

export default function DashboardPage() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}

function Dashboard() {
  const { data: me } = useMe();
  const { data: boards, isLoading } = useBoards();
  const { data: stats } = useMyStats();
  const create = useCreateBoard();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1' });
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await create.mutateAsync({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        color: form.color,
      });
      setOpen(false);
      setForm({ name: '', description: '', color: '#6366f1' });
    } catch (e: any) {
      setError(e.message);
    }
  }

  const completedTotal = stats?.completionTrend.reduce((a, b) => a + b.count, 0) ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back{me?.profile?.displayName ? `, ${me.profile.displayName}` : ''}. Here&apos;s a snapshot of your work.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New board
        </Button>
      </header>

      {/* Stat cards */}
      <section className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          icon={Layers}
          label="Boards"
          value={stats?.totals.boards ?? 0}
          tone="brand"
        />
        <StatCard
          icon={Clock3}
          label="Assigned to me"
          value={stats?.totals.assigned ?? 0}
          tone="blue"
          hint={`${(stats?.assigned.PENDING ?? 0) + (stats?.assigned.ONGOING ?? 0)} open`}
        />
        <StatCard
          icon={CheckCircle2}
          label="Done (30d)"
          value={completedTotal}
          tone="emerald"
        />
        <StatCard
          icon={TrendingUp}
          label="Reported by me"
          value={stats?.totals.reported ?? 0}
          tone="amber"
        />
      </section>

      {/* Charts row */}
      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold">Completion trend · last 30 days</h3>
          {stats ? (
            <CompletionTrend data={stats.completionTrend} />
          ) : (
            <div className="h-56 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold">My tasks by status</h3>
          {stats ? (
            <>
              <StatusDonut counts={stats.assigned} />
              <div className="mt-3">
                <StatusLegend counts={stats.assigned} />
              </div>
            </>
          ) : (
            <div className="h-56 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          )}
        </div>
      </section>

      {/* Due-soon list */}
      {stats && stats.dueSoon.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold">Due this week</h3>
          <DueSoonList items={stats.dueSoon} />
        </section>
      )}

      {/* Boards */}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Your boards</h2>
        {isLoading ? (
          <PageLoader />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards?.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
                <Layers className="mx-auto h-10 w-10 text-slate-400" />
                <h3 className="mt-4 text-lg font-semibold">No boards yet</h3>
                <p className="mt-1 text-sm text-slate-500">Create your first board to get started.</p>
                <Button className="mt-4" onClick={() => setOpen(true)}>
                  <Plus className="h-4 w-4" /> New board
                </Button>
              </div>
            )}

            {boards?.map((b) => (
              <Link
                key={b.id}
                href={`/boards/${b.id}`}
                className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="h-2 w-12 rounded-full" style={{ backgroundColor: b.color ?? '#6366f1' }} />
                <h3 className="mt-3 text-lg font-semibold group-hover:text-brand">{b.name}</h3>
                {b.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{b.description}</p>
                )}
                <div className="mt-4 flex items-center justify-between">
                  <AvatarStack users={(b.members ?? []).map((m) => m.user)} max={4} size="sm" />
                  <div className="text-xs text-slate-500">{b._count?.tasks ?? 0} tasks</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create board"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} loading={create.isPending} disabled={!form.name.trim()}>
              Create board
            </Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="b-name">Name</Label>
            <Input
              id="b-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Launch plan"
              required
              autoFocus
            />
          </div>
          <div>
            <Label htmlFor="b-desc">Description</Label>
            <Textarea
              id="b-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="What's this board for?"
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="b-color">Accent color</Label>
            <div className="flex items-center gap-2">
              <input
                id="b-color"
                type="color"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                className="h-10 w-14 cursor-pointer rounded-md border border-slate-300 bg-white dark:border-slate-700"
              />
              <span className="text-xs text-slate-500">{form.color}</span>
            </div>
          </div>
          {error && <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        </form>
      </Modal>
    </div>
  );
}
