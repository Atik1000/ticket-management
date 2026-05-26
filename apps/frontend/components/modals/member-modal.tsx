'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input, Label } from '../ui/input';
import { Select } from '../ui/select';
import { Avatar } from '../ui/avatar';
import { useAddMember, useUserSearch } from '../../lib/hooks/queries';
import type { UserLite } from '../../lib/types';

export function MemberModal({
  open,
  onClose,
  boardId,
  existingMemberIds,
}: {
  open: boolean;
  onClose: () => void;
  boardId: string;
  existingMemberIds: Set<string>;
}) {
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<UserLite | null>(null);
  const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
  const [error, setError] = useState<string | null>(null);

  const search = useUserSearch(q);
  const add = useAddMember(boardId);

  async function submit(payload: { username?: string; email?: string }) {
    setError(null);
    try {
      await add.mutateAsync({ ...payload, role });
      onClose();
      setQ('');
      setPicked(null);
      setRole('MEMBER');
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add board member"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => {
              if (picked) {
                submit({ username: picked.username ?? undefined, email: picked.email ?? undefined });
              } else if (q.includes('@')) {
                submit({ email: q.trim() });
              } else if (q.trim()) {
                submit({ username: q.trim() });
              }
            }}
            loading={add.isPending}
            disabled={!picked && !q.trim()}
          >
            Add member
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <Label>Search by username or email</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPicked(null);
              }}
              placeholder="alice or alice@…"
              className="pl-9"
              autoFocus
            />
          </div>
        </div>

        {q.trim().length >= 2 && !picked && (
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
            {search.isLoading && <li className="p-3 text-sm text-slate-400">Searching…</li>}
            {search.data?.length === 0 && (
              <li className="p-3 text-sm text-slate-400">
                No users found. We&apos;ll try to add by raw input on submit.
              </li>
            )}
            {search.data
              ?.filter((u) => !existingMemberIds.has(u.id))
              .map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(u);
                      setQ(u.username ?? u.email ?? '');
                    }}
                    className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Avatar
                      name={u.profile?.displayName ?? u.username}
                      src={u.profile?.avatarUrl}
                      size="sm"
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {u.profile?.displayName ?? u.username ?? u.email}
                      </span>
                      <span className="text-xs text-slate-500">{u.email}</span>
                    </div>
                  </button>
                </li>
              ))}
          </ul>
        )}

        <div>
          <Label>Role</Label>
          <Select value={role} onChange={(e) => setRole(e.target.value as 'MEMBER' | 'ADMIN')}>
            <option value="MEMBER">Member — can view and edit tasks</option>
            <option value="ADMIN">Admin — can manage board and members</option>
          </Select>
        </div>

        {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</div>}
      </div>
    </Modal>
  );
}
