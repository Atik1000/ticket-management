'use client';

import Link from 'next/link';
import { format, isToday, isTomorrow, isPast } from 'date-fns';
import { Calendar } from 'lucide-react';
import { Badge, PRIORITY_TONE } from '../ui/badge';
import { cn } from '../../lib/cn';
import type { MyStats } from '../../lib/types';

export function DueSoonList({ items }: { items: MyStats['dueSoon'] }) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">Nothing due in the next 7 days.</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((t) => {
        const due = t.dueDate ? new Date(t.dueDate) : null;
        const overdue = due ? isPast(due) : false;
        return (
          <li key={t.id}>
            <Link
              href={`/boards/${t.board.id}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 transition hover:border-brand dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{t.title}</p>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.board.color ?? '#6366f1' }} />
                    {t.board.name}
                  </span>
                  {due && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        overdue && 'text-rose-600 dark:text-rose-400',
                      )}
                    >
                      <Calendar className="h-3 w-3" />
                      {isToday(due) ? 'Today' : isTomorrow(due) ? 'Tomorrow' : format(due, 'MMM d')}
                    </span>
                  )}
                </div>
              </div>
              <Badge tone={PRIORITY_TONE[t.priority] ?? 'slate'}>{t.priority}</Badge>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
