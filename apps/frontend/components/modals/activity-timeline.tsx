'use client';

import { formatDistanceToNow } from 'date-fns';
import {
  ArrowRight,
  CheckCircle2,
  CornerUpRight,
  MessageSquare,
  MessageSquareOff,
  Pencil,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Spinner } from '../ui/spinner';
import { useTaskActivity } from '../../lib/hooks/queries';
import type { ActivityLog, ActivityType } from '../../lib/types';

const ICON: Record<ActivityType, React.ReactNode> = {
  TASK_CREATED:    <Plus className="h-3.5 w-3.5" />,
  TASK_UPDATED:    <Pencil className="h-3.5 w-3.5" />,
  TASK_MOVED:      <CornerUpRight className="h-3.5 w-3.5" />,
  TASK_ASSIGNED:   <UserPlus className="h-3.5 w-3.5" />,
  TASK_DELETED:    <Trash2 className="h-3.5 w-3.5" />,
  COMMENT_ADDED:   <MessageSquare className="h-3.5 w-3.5" />,
  COMMENT_DELETED: <MessageSquareOff className="h-3.5 w-3.5" />,
  MEMBER_ADDED:    <UserPlus className="h-3.5 w-3.5" />,
  MEMBER_REMOVED:  <UserMinus className="h-3.5 w-3.5" />,
  BOARD_CREATED:   <Plus className="h-3.5 w-3.5" />,
  BOARD_UPDATED:   <Pencil className="h-3.5 w-3.5" />,
};

function describe(a: ActivityLog): React.ReactNode {
  const actor = a.actor.profile?.displayName ?? a.actor.username ?? 'Someone';
  switch (a.type) {
    case 'TASK_CREATED':
      return <><strong>{actor}</strong> created this task</>;
    case 'TASK_UPDATED':
      return <><strong>{actor}</strong> updated this task</>;
    case 'TASK_MOVED':
      return (
        <>
          <strong>{actor}</strong> moved this task
          {a.metadata?.from && a.metadata?.to && (
            <>
              {' '}from <code className="rounded bg-slate-100 px-1 text-[11px] dark:bg-slate-800">{a.metadata.from}</code>
              {' '}<ArrowRight className="inline h-3 w-3" />{' '}
              <code className="rounded bg-slate-100 px-1 text-[11px] dark:bg-slate-800">{a.metadata.to}</code>
            </>
          )}
        </>
      );
    case 'TASK_ASSIGNED':
      return <><strong>{actor}</strong> assigned this task</>;
    case 'TASK_DELETED':
      return <><strong>{actor}</strong> deleted this task</>;
    case 'COMMENT_ADDED':
      return <><strong>{actor}</strong> commented</>;
    case 'COMMENT_DELETED':
      return <><strong>{actor}</strong> deleted a comment</>;
    case 'MEMBER_ADDED':
      return <><strong>{actor}</strong> added a member</>;
    case 'MEMBER_REMOVED':
      return <><strong>{actor}</strong> removed a member</>;
    case 'BOARD_CREATED':
      return <><strong>{actor}</strong> created the board</>;
    case 'BOARD_UPDATED':
      return <><strong>{actor}</strong> updated the board</>;
    default:
      return actor;
  }
}

export function ActivityTimeline({ taskId }: { taskId: string }) {
  const { data, isLoading } = useTaskActivity(taskId);

  if (isLoading) {
    return <div className="flex justify-center py-4"><Spinner /></div>;
  }
  if (!data || data.length === 0) {
    return <p className="py-4 text-center text-sm text-slate-400">No activity yet.</p>;
  }

  return (
    <ol className="relative space-y-3 pl-4">
      <span className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-200 dark:bg-slate-800" />
      {data.map((a) => (
        <li key={a.id} className="relative pl-5">
          <span className="absolute -left-[2px] top-1 grid h-4 w-4 place-items-center rounded-full bg-white ring-2 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
            <span className="text-slate-500 dark:text-slate-400">{ICON[a.type] ?? <CheckCircle2 className="h-3 w-3" />}</span>
          </span>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <Avatar
                name={a.actor.profile?.displayName ?? a.actor.username}
                src={a.actor.profile?.avatarUrl}
                size="xs"
              />
              <span>{describe(a)}</span>
            </div>
            <time className="shrink-0 text-xs text-slate-400">
              {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
