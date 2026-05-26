'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';
import { MessageSquare, Paperclip, Calendar } from 'lucide-react';
import { Badge, PRIORITY_TONE } from '../ui/badge';
import { Avatar } from '../ui/avatar';
import { cn } from '../../lib/cn';
import type { Task } from '../../lib/types';

export function TaskCard({
  task,
  onClick,
  dragging,
}: {
  task: Task;
  onClick?: () => void;
  dragging?: boolean;
}) {
  const sortable = useSortable({ id: task.id, data: { type: 'task', task } });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  };

  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'COMPLETE';

  return (
    <div
      ref={sortable.setNodeRef}
      {...sortable.attributes}
      {...sortable.listeners}
      style={style}
      onClick={(e) => {
        // ignore click that's actually a drag end
        if (sortable.isDragging) return;
        onClick?.();
      }}
      className={cn(
        'group cursor-grab rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing dark:border-slate-800 dark:bg-slate-900',
        (sortable.isDragging || dragging) && 'opacity-50 shadow-lg ring-2 ring-brand/60',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-medium leading-snug">{task.title}</h4>
        <Badge tone={PRIORITY_TONE[task.priority] ?? 'slate'}>{task.priority}</Badge>
      </div>

      {task.description && (
        <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
          {task.description}
        </p>
      )}

      {task.labels?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((l) => (
            <Badge key={l} tone="violet">{l}</Badge>
          ))}
          {task.labels.length > 3 && (
            <Badge tone="slate">+{task.labels.length - 3}</Badge>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3">
          {task.dueDate && (
            <span className={cn('inline-flex items-center gap-1', overdue && 'text-rose-600 dark:text-rose-400')}>
              <Calendar className="h-3 w-3" />
              {format(new Date(task.dueDate), 'MMM d')}
            </span>
          )}
          {task._count && task._count.comments > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {task._count.comments}
            </span>
          )}
          {task._count && task._count.attachments > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              {task._count.attachments}
            </span>
          )}
        </div>
        {task.assignee && (
          <Avatar
            name={task.assignee.profile?.displayName ?? task.assignee.username}
            src={task.assignee.profile?.avatarUrl}
            size="xs"
          />
        )}
      </div>
    </div>
  );
}
