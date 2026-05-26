'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { SmilePlus, Trash2 } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Textarea } from '../ui/input';
import { Spinner } from '../ui/spinner';
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useMe,
  useReactToComment,
  useUserSearch,
} from '../../lib/hooks/queries';
import { renderMarkdown } from '../../lib/markdown';

const QUICK_REACTIONS = ['👍', '❤️', '🎉', '🚀', '👀', '🙏', '😂', '🔥'];

export function CommentThread({ taskId }: { taskId: string }) {
  const { data: me } = useMe();
  const { data: comments, isLoading } = useComments(taskId);
  const create = useCreateComment(taskId);
  const remove = useDeleteComment(taskId);
  const react = useReactToComment(taskId);
  const [body, setBody] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // @mention autocomplete
  const mentionState = useMentionState(body, textareaRef.current);
  const mentionResults = useUserSearch(mentionState.query);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    await create.mutateAsync(text);
    setBody('');
  }

  function applyMention(username: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const before = body.slice(0, mentionState.from);
    const after = body.slice(ta.selectionStart);
    const next = `${before}@${username} ${after}`;
    setBody(next);
    requestAnimationFrame(() => {
      const cursor = (before + `@${username} `).length;
      ta.focus();
      ta.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : (
        <ul className="space-y-3">
          {comments?.length === 0 && (
            <p className="py-4 text-center text-sm text-slate-400">No comments yet.</p>
          )}
          {comments?.map((c) => {
            const name = c.author.profile?.displayName ?? c.author.username ?? 'User';
            const canDelete = me?.id === c.authorId || me?.role === 'ADMIN';
            const reactions = groupReactions(c.reactions ?? []);
            return (
              <li key={c.id} className="flex gap-3">
                <Avatar name={name} src={c.author.profile?.avatarUrl} size="sm" />
                <div className="flex-1 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{name}</span>
                    <span className="flex items-center gap-2">
                      <time>{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</time>
                      {canDelete && (
                        <button
                          onClick={() => remove.mutate(c.id)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-700"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                    {renderMarkdown(c.body)}
                  </div>
                  <ReactionRow
                    commentId={c.id}
                    groups={reactions}
                    myId={me?.id}
                    onToggle={(emoji) => react.mutate({ commentId: c.id, emoji })}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={onSubmit} className="relative space-y-2">
        <Textarea
          ref={textareaRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a comment… **markdown**, `code`, @mentions, Cmd/Ctrl+Enter to post"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') onSubmit(e as any);
          }}
        />
        {mentionState.active && mentionResults.data && mentionResults.data.length > 0 && (
          <ul className="absolute left-2 right-2 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {mentionResults.data.slice(0, 6).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => applyMention(u.username ?? '')}
                  disabled={!u.username}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                >
                  <Avatar name={u.profile?.displayName ?? u.username} src={u.profile?.avatarUrl} size="xs" />
                  <span className="font-medium">{u.profile?.displayName ?? u.username}</span>
                  {u.username && <span className="text-xs text-slate-500">@{u.username}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Supports <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">**bold**</code>,
            <code className="ml-1 rounded bg-slate-100 px-1 dark:bg-slate-800">`code`</code>, links, lists & @mentions.
          </p>
          <Button type="submit" size="sm" loading={create.isPending} disabled={!body.trim()}>
            Post comment
          </Button>
        </div>
      </form>
    </div>
  );
}

function groupReactions(rs: { emoji: string; userId: string }[]) {
  const groups = new Map<string, { emoji: string; users: string[] }>();
  for (const r of rs) {
    const existing = groups.get(r.emoji);
    if (existing) existing.users.push(r.userId);
    else groups.set(r.emoji, { emoji: r.emoji, users: [r.userId] });
  }
  return Array.from(groups.values());
}

function ReactionRow({
  commentId,
  groups,
  myId,
  onToggle,
}: {
  commentId: string;
  groups: { emoji: string; users: string[] }[];
  myId?: string;
  onToggle: (emoji: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) setPickerOpen(false);
    }
    if (pickerOpen) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [pickerOpen]);

  if (groups.length === 0 && !pickerOpen) {
    return (
      <div className="mt-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-200 dark:border-slate-700 dark:hover:bg-slate-700"
          aria-label={`Add reaction to ${commentId}`}
        >
          <SmilePlus className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="relative mt-2 flex flex-wrap items-center gap-1">
      {groups.map((g) => {
        const mine = myId ? g.users.includes(myId) : false;
        return (
          <button
            key={g.emoji}
            type="button"
            onClick={() => onToggle(g.emoji)}
            className={
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ' +
              (mine
                ? 'border-brand bg-brand/10 text-brand'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700')
            }
            title={`${g.users.length} reaction${g.users.length === 1 ? '' : 's'}`}
          >
            <span>{g.emoji}</span>
            <span className="text-[10px] font-semibold">{g.users.length}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setPickerOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-200 dark:border-slate-700 dark:hover:bg-slate-700"
        aria-label="Add reaction"
      >
        <SmilePlus className="h-3 w-3" />
      </button>
      {pickerOpen && (
        <div className="absolute bottom-full left-0 z-10 mb-1 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          {QUICK_REACTIONS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                onToggle(e);
                setPickerOpen(false);
              }}
              className="rounded p-1 text-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function useMentionState(body: string, ta: HTMLTextAreaElement | null) {
  return useMemo(() => {
    if (!ta) return { active: false, query: '', from: 0 };
    const caret = ta.selectionStart ?? body.length;
    const before = body.slice(0, caret);
    const match = before.match(/(?:^|[\s(])@([A-Za-z0-9_-]{0,30})$/);
    if (!match) return { active: false, query: '', from: 0 };
    const from = caret - match[1].length - 1; // index of '@'
    return { active: match[1].length >= 1, query: match[1], from };
  }, [body, ta]);
}
