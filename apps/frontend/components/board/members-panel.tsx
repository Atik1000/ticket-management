'use client';

import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { MemberModal } from '../modals/member-modal';
import { useMe, useRemoveMember } from '../../lib/hooks/queries';
import { useOnlineSet } from '../../lib/store/presence';
import type { Member } from '../../lib/types';

export function MembersPanel({
  boardId,
  members,
  ownerId,
}: {
  boardId: string;
  members: Member[];
  ownerId: string;
}) {
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const remove = useRemoveMember(boardId);
  const online = useOnlineSet(boardId);

  const myMember = members.find((m) => m.user.id === me?.id);
  const canManage = myMember?.role === 'OWNER' || myMember?.role === 'ADMIN';

  const ids = new Set(members.map((m) => m.user.id));
  const onlineCount = members.filter((m) => online.has(m.user.id)).length;

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Members</h3>
          {onlineCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {onlineCount} online
            </span>
          )}
        </div>
        {canManage && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add
          </Button>
        )}
      </header>

      <ul className="space-y-2">
        {members.map((m) => {
          const u = m.user;
          const isOwner = m.role === 'OWNER';
          const isOnline = online.has(u.id);
          return (
            <li key={u.id} className="flex items-center justify-between gap-2 rounded-lg p-1 hover:bg-slate-50 dark:hover:bg-slate-800">
              <div className="flex items-center gap-2">
                <Avatar
                  name={u.profile?.displayName ?? u.username}
                  src={u.profile?.avatarUrl}
                  size="sm"
                  online={isOnline}
                />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">
                    {u.profile?.displayName ?? u.username ?? u.email}
                  </span>
                  <span className="text-xs text-slate-500">{u.email}</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Badge tone={isOwner ? 'pink' : m.role === 'ADMIN' ? 'violet' : 'slate'}>{m.role}</Badge>
                {canManage && !isOwner && me?.id !== u.id && (
                  <button
                    onClick={() => {
                      if (confirm(`Remove ${u.username ?? u.email} from this board?`)) {
                        remove.mutate(u.id);
                      }
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                    aria-label="Remove member"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <MemberModal
        open={open}
        onClose={() => setOpen(false)}
        boardId={boardId}
        existingMemberIds={ids}
      />
    </aside>
  );
}
