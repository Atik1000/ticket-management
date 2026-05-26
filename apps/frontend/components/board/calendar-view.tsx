'use client';

import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge, PRIORITY_TONE, STATUS_TONE } from '../ui/badge';
import { cn } from '../../lib/cn';
import type { Task } from '../../lib/types';

export function CalendarView({
  tasks,
  onOpen,
  onCreateOnDate,
}: {
  tasks: Task[];
  onOpen: (task: Task) => void;
  onCreateOnDate?: (date: Date) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const tasksByDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const key = format(new Date(t.dueDate), 'yyyy-MM-dd');
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    }
    return map;
  }, [tasks]);

  const undated = tasks.filter((t) => !t.dueDate);

  return (
    <div>
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{format(cursor, 'MMMM yyyy')}</h2>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setCursor((c) => addMonths(c, -1))} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const d = new Date();
              d.setDate(1);
              setCursor(d);
            }}
          >
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCursor((c) => addMonths(c, 1))} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-7 overflow-hidden rounded-2xl border border-slate-200 bg-white text-xs dark:border-slate-800 dark:bg-slate-900">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div
            key={d}
            className="border-b border-slate-200 bg-slate-50 px-2 py-2 text-center font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/40"
          >
            {d}
          </div>
        ))}

        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const list = tasksByDay.get(key) ?? [];
          const inMonth = isSameMonth(day, cursor);
          const today = isToday(day);

          return (
            <div
              key={key}
              className={cn(
                'group relative min-h-[110px] border-b border-r border-slate-100 p-1.5 dark:border-slate-800',
                !inMonth && 'bg-slate-50/40 text-slate-400 dark:bg-slate-950/40',
                today && 'bg-brand/5',
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold',
                    today
                      ? 'bg-brand text-white'
                      : inMonth
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400',
                  )}
                >
                  {format(day, 'd')}
                </span>
                {onCreateOnDate && inMonth && (
                  <button
                    type="button"
                    onClick={() => onCreateOnDate(day)}
                    className="opacity-0 transition group-hover:opacity-100"
                    aria-label="New task on this day"
                  >
                    <span className="text-[18px] leading-none text-slate-400 hover:text-brand">+</span>
                  </button>
                )}
              </div>

              <ul className="space-y-1">
                {list.slice(0, 3).map((t) => (
                  <li key={t.id}>
                    <button
                      onClick={() => onOpen(t)}
                      className="w-full truncate rounded-md border-l-2 bg-slate-100 px-1.5 py-0.5 text-left text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      style={{ borderLeftColor: priorityColor(t.priority) }}
                      title={t.title}
                    >
                      {t.title}
                    </button>
                  </li>
                ))}
                {list.length > 3 && (
                  <li className="px-1.5 text-[10px] text-slate-500">+{list.length - 3} more</li>
                )}
              </ul>
            </div>
          );
        })}
      </div>

      {undated.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-2 text-sm font-semibold">No due date · {undated.length}</h3>
          <ul className="flex flex-wrap gap-2">
            {undated.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => onOpen(t)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs hover:border-brand dark:border-slate-700"
                >
                  <Badge tone={STATUS_TONE[t.status]}>{t.status}</Badge>
                  <span className="truncate max-w-[180px]">{t.title}</span>
                  <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function priorityColor(p: Task['priority']): string {
  switch (p) {
    case 'URGENT': return '#ef4444';
    case 'HIGH':   return '#f59e0b';
    case 'MEDIUM': return '#3b82f6';
    default:       return '#94a3b8';
  }
}
