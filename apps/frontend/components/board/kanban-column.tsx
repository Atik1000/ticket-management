'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { TaskCard } from './task-card';
import { Button } from '../ui/button';
import { cn } from '../../lib/cn';
import type { Task, TaskStatus } from '../../lib/types';

export interface ColumnDef {
  key: TaskStatus;
  label: string;
  accent: string;
  ring: string;
}

export function KanbanColumn({
  column,
  tasks,
  onAdd,
  onOpen,
}: {
  column: ColumnDef;
  tasks: Task[];
  onAdd: (status: TaskStatus) => void;
  onOpen: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.key, data: { type: 'column', status: column.key } });

  return (
    <section
      className={cn(
        'flex h-full min-h-[60vh] flex-col rounded-2xl bg-slate-100/70 p-3 dark:bg-slate-900/60',
        isOver && 'ring-2 ring-brand/60',
      )}
    >
      <header className="flex items-center justify-between px-1 pb-3">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', column.accent)} />
          <h3 className="text-sm font-semibold">{column.label}</h3>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {tasks.length}
          </span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => onAdd(column.key)} aria-label="Add task">
          <Plus className="h-4 w-4" />
        </Button>
      </header>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {tasks.map((t) => (
            <TaskCard key={t.id} task={t} onClick={() => onOpen(t)} />
          ))}
          {tasks.length === 0 && (
            <button
              type="button"
              onClick={() => onAdd(column.key)}
              className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-xs text-slate-400 hover:border-brand hover:text-brand dark:border-slate-700"
            >
              + Add task
            </button>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
