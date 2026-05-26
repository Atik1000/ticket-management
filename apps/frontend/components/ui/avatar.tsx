'use client';

import { cn } from '../../lib/cn';

function initialsFor(name?: string | null) {
  if (!name) return '?';
  const parts = name.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length === 0) return name.slice(0, 2).toUpperCase();
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

function colorFor(seed?: string | null) {
  const palette = [
    'bg-rose-500', 'bg-pink-500', 'bg-fuchsia-500', 'bg-purple-500',
    'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-sky-500',
    'bg-cyan-500', 'bg-teal-500', 'bg-emerald-500', 'bg-green-500',
    'bg-lime-500', 'bg-amber-500', 'bg-orange-500', 'bg-red-500',
  ];
  if (!seed) return palette[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return palette[hash % palette.length];
}

export function Avatar({
  name,
  src,
  size = 'md',
  className,
  online,
}: {
  name?: string | null;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  online?: boolean;
}) {
  const sizes = {
    xs: 'h-5 w-5 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-sm',
    lg: 'h-12 w-12 text-base',
  };
  const dotSizes = {
    xs: 'h-1.5 w-1.5',
    sm: 'h-2 w-2',
    md: 'h-2.5 w-2.5',
    lg: 'h-3 w-3',
  };
  const inner = src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name ?? 'avatar'}
      className={cn('rounded-full object-cover ring-2 ring-white dark:ring-slate-900', sizes[size], className)}
    />
  ) : (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-900',
        colorFor(name),
        sizes[size],
        className,
      )}
      title={name ?? undefined}
    >
      {initialsFor(name)}
    </span>
  );

  if (online === undefined) return inner;

  return (
    <span className="relative inline-flex">
      {inner}
      <span
        aria-label={online ? 'online' : 'offline'}
        title={online ? 'Online' : 'Offline'}
        className={cn(
          'absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-white dark:ring-slate-900',
          dotSizes[size],
          online ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600',
        )}
      />
    </span>
  );
}

export function AvatarStack({
  users,
  max = 3,
  size = 'sm',
}: {
  users: Array<{ id: string; username?: string | null; profile?: { displayName?: string | null; avatarUrl?: string | null } | null }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const shown = users.slice(0, max);
  const overflow = users.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((u) => (
        <Avatar
          key={u.id}
          name={u.profile?.displayName ?? u.username ?? u.id}
          src={u.profile?.avatarUrl}
          size={size}
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-700 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900',
            size === 'xs' ? 'h-5 w-5 text-[10px]' : 'h-7 w-7 text-xs',
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
