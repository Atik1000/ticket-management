'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar as CalendarIcon, LayoutGrid, Plus, Sparkles } from 'lucide-react';
import { AppShell } from '../../../components/layout/app-shell';
import { Button } from '../../../components/ui/button';
import { PageLoader } from '../../../components/ui/spinner';
import { KanbanBoard } from '../../../components/board/kanban-board';
import { CalendarView } from '../../../components/board/calendar-view';
import { MembersPanel } from '../../../components/board/members-panel';
import { TaskModal } from '../../../components/modals/task-modal';
import { SummaryModal } from '../../../components/modals/summary-modal';
import { useBoard } from '../../../lib/hooks/queries';
import { useBoardRealtime } from '../../../lib/hooks/use-board-realtime';
import { useShortcuts } from '../../../lib/store/shortcuts';
import { cn } from '../../../lib/cn';
import type { Task, TaskStatus } from '../../../lib/types';

export default function BoardPage() {
  return (
    <AppShell>
      <BoardView />
    </AppShell>
  );
}

function BoardView() {
  const params = useParams<{ id: string }>();
  const { data: board, isLoading, error } = useBoard(params.id);
  useBoardRealtime(board?.id);

  const [view, setView] = useState<'kanban' | 'calendar'>('kanban');
  const [modal, setModal] = useState<
    | { kind: 'create'; status: TaskStatus; dueDate?: Date }
    | { kind: 'edit'; task: Task }
    | null
  >(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Register the "press c to create" handler for this board.
  const registerNewTask = useShortcuts((s) => s.registerNewTask);
  useEffect(() => {
    registerNewTask(() => setModal({ kind: 'create', status: 'PENDING' }));
    return () => registerNewTask(null);
  }, [registerNewTask]);

  if (isLoading) return <PageLoader label="Loading board…" />;
  if (error) return <p className="p-6 text-rose-700">{(error as Error).message}</p>;
  if (!board) return null;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" /> Back to boards
      </Link>

      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: board.color ?? '#6366f1' }}
            />
            <h1 className="text-3xl font-bold tracking-tight">{board.name}</h1>
          </div>
          {board.description && (
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{board.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle view={view} onChange={setView} />
          <Button variant="outline" onClick={() => setSummaryOpen(true)}>
            <Sparkles className="h-4 w-4" /> Summarize
          </Button>
          <Button onClick={() => setModal({ kind: 'create', status: 'PENDING' })}>
            <Plus className="h-4 w-4" /> New task
          </Button>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          {view === 'kanban' ? (
            <KanbanBoard
              boardId={board.id}
              tasks={board.tasks}
              onAdd={(status) => setModal({ kind: 'create', status })}
              onOpen={(task) => setModal({ kind: 'edit', task })}
            />
          ) : (
            <CalendarView
              tasks={board.tasks}
              onOpen={(task) => setModal({ kind: 'edit', task })}
              onCreateOnDate={(date) => setModal({ kind: 'create', status: 'PENDING', dueDate: date })}
            />
          )}
        </div>
        <div>
          <MembersPanel boardId={board.id} members={board.members} ownerId={board.ownerId ?? ''} />
        </div>
      </div>

      <TaskModal
        open={modal !== null}
        onClose={() => setModal(null)}
        boardId={board.id}
        mode={modal}
        members={board.members}
      />

      <SummaryModal open={summaryOpen} onClose={() => setSummaryOpen(false)} boardId={board.id} />
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: 'kanban' | 'calendar'; onChange: (v: 'kanban' | 'calendar') => void }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm dark:bg-slate-800">
      <button
        type="button"
        onClick={() => onChange('kanban')}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition',
          view === 'kanban'
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300',
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        Board
      </button>
      <button
        type="button"
        onClick={() => onChange('calendar')}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition',
          view === 'calendar'
            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300',
        )}
      >
        <CalendarIcon className="h-3.5 w-3.5" />
        Calendar
      </button>
    </div>
  );
}
