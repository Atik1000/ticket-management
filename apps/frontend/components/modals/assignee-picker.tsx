'use client';

import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { cn } from '../../lib/cn';
import type { Member, UserLite } from '../../lib/types';

export function AssigneePicker({
  members,
  value,
  onChange,
}: {
  members: Member[];
  value?: string | null;
  onChange: (userId: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const selected = members.find((m) => m.user.id === value)?.user;

  const filtered = members.filter((m) => {
    if (!q) return true;
    const needle = q.toLowerCase();
    return (
      m.user.username?.toLowerCase().includes(needle) ||
      m.user.email?.toLowerCase().includes(needle) ||
      m.user.profile?.displayName?.toLowerCase().includes(needle)
    );
  });

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
      >
        {selected ? (
          <span className="flex items-center gap-2">
            <Avatar
              name={selected.profile?.displayName ?? selected.username}
              src={selected.profile?.avatarUrl}
              size="xs"
            />
            <span>{selected.profile?.displayName ?? selected.username ?? selected.email}</span>
          </span>
        ) : (
          <span className="text-slate-400">Unassigned</span>
        )}
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search members"
            className="mb-2 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-sm focus:border-brand focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            autoFocus
          />
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-800',
              !value && 'bg-slate-100 dark:bg-slate-800',
            )}
          >
            <span className="text-slate-500">Unassigned</span>
            {!value && <Check className="h-4 w-4" />}
          </button>
          <ul className="mt-1 max-h-56 overflow-y-auto">
            {filtered.map((m) => {
              const u = m.user;
              const label = u.profile?.displayName ?? u.username ?? u.email ?? u.id;
              const checked = value === u.id;
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(u.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800',
                      checked && 'bg-slate-100 dark:bg-slate-800',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Avatar
                        name={u.profile?.displayName ?? u.username}
                        src={u.profile?.avatarUrl}
                        size="xs"
                      />
                      <span>{label}</span>
                    </span>
                    {checked && <Check className="h-4 w-4" />}
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="px-2 py-3 text-center text-xs text-slate-400">No members</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export function UsersToMembers(members: Member[]): UserLite[] {
  return members.map((m) => m.user);
}
