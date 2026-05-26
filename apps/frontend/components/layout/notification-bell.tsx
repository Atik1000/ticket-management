'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Check, CheckCheck, MessageSquare, MoveRight, Trash2, UserPlus } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { cn } from '../../lib/cn';
import {
  useDeleteNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from '../../lib/hooks/queries';
import { useNotificationsRealtime } from '../../lib/hooks/use-notifications-realtime';
import type { Notification } from '../../lib/types';

const TYPE_ICON: Record<string, React.ReactNode> = {
  TASK_ASSIGNED: <UserPlus className="h-3.5 w-3.5" />,
  TASK_COMPLETED: <Check className="h-3.5 w-3.5" />,
  TASK_MOVED: <MoveRight className="h-3.5 w-3.5" />,
  COMMENT_ADDED: <MessageSquare className="h-3.5 w-3.5" />,
  MENTIONED: <MessageSquare className="h-3.5 w-3.5" />,
  BOARD_INVITE: <UserPlus className="h-3.5 w-3.5" />,
};

export function NotificationBell() {
  useNotificationsRealtime();
  const { data: unread } = useUnreadCount();
  const { data: list = [] } = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const remove = useDeleteNotification();

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const count = unread?.count ?? 0;

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <span className="absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full z-40 mt-2 w-[360px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <h3 className="text-sm font-semibold">Notifications</h3>
              {count > 0 && (
                <button
                  onClick={() => markAll.mutate()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              )}
            </header>

            <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
              {list.length === 0 && (
                <li className="p-6 text-center text-sm text-slate-400">You&apos;re all caught up.</li>
              )}
              {list.map((n) => (
                <NotificationRow
                  key={n.id}
                  notification={n}
                  onRead={() => markRead.mutate(n.id)}
                  onDelete={() => remove.mutate(n.id)}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationRow({
  notification: n,
  onRead,
  onDelete,
  onNavigate,
}: {
  notification: Notification;
  onRead: () => void;
  onDelete: () => void;
  onNavigate: () => void;
}) {
  const href = n.boardId ? `/boards/${n.boardId}` : '/dashboard';
  const actorName = n.actor?.profile?.displayName ?? n.actor?.username ?? 'System';
  return (
    <li className={cn('flex items-start gap-3 px-4 py-3 transition-colors', !n.read && 'bg-brand/5 dark:bg-brand/10')}>
      <Avatar
        name={actorName}
        src={n.actor?.profile?.avatarUrl}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <Link
          href={href}
          onClick={() => {
            if (!n.read) onRead();
            onNavigate();
          }}
          className="block text-sm text-slate-800 hover:text-brand dark:text-slate-100"
        >
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] uppercase tracking-wide text-slate-500">
            {TYPE_ICON[n.type] ?? <Bell className="h-3 w-3" />}
            {n.type.replace('_', ' ').toLowerCase()}
          </span>
          <span className="block">{n.message}</span>
          <time className="mt-0.5 block text-xs text-slate-400">
            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
          </time>
        </Link>
      </div>
      <div className="flex flex-col gap-1">
        {!n.read && (
          <button
            onClick={onRead}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Mark read"
            title="Mark read"
          >
            <Check className="h-3 w-3" />
          </button>
        )}
        <button
          onClick={onDelete}
          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
          aria-label="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </li>
  );
}
