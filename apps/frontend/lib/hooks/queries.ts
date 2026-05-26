'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activity as activityApi,
  admin as adminApi,
  ai as aiApi,
  attachments as attachmentsApi,
  auth as authApi,
  boards as boardsApi,
  comments as commentsApi,
  notifications as notifsApi,
  stats as statsApi,
  tasks as tasksApi,
  users as usersApi,
  type CreateTaskBody,
} from '../api';
import type { Attachment, Board, Comment, Notification, SystemRole, Task, TaskStatus } from '../types';

export const queryKeys = {
  me: ['me'] as const,
  boards: ['boards'] as const,
  board: (id: string) => ['boards', id] as const,
  comments: (taskId: string) => ['comments', taskId] as const,
  userSearch: (q: string) => ['users', 'search', q] as const,
  notifications: ['notifications'] as const,
  notificationsUnread: ['notifications', 'unread'] as const,
  activityBoard: (boardId: string) => ['activity', 'board', boardId] as const,
  activityTask: (taskId: string) => ['activity', 'task', taskId] as const,
  attachments: (taskId: string) => ['attachments', taskId] as const,
  statsMe: ['stats', 'me'] as const,
  statsBoard: (boardId: string) => ['stats', 'board', boardId] as const,
  adminStats: ['admin', 'stats'] as const,
  adminUsers: (q: string, skip: number) => ['admin', 'users', q, skip] as const,
  adminBoards: (skip: number) => ['admin', 'boards', skip] as const,
};

// ---------- queries ----------

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => authApi.me() });
}

export function useBoards() {
  return useQuery({ queryKey: queryKeys.boards, queryFn: () => boardsApi.list() });
}

export function useBoard(id: string) {
  return useQuery({
    queryKey: queryKeys.board(id),
    queryFn: () => boardsApi.get(id),
    enabled: Boolean(id),
  });
}

export function useComments(taskId: string | null) {
  return useQuery({
    queryKey: queryKeys.comments(taskId ?? ''),
    queryFn: () => commentsApi.list(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useUserSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: queryKeys.userSearch(q),
    queryFn: () => usersApi.search(q),
    enabled: q.length >= 2,
    staleTime: 30_000,
  });
}

// ---------- mutations ----------

export function useCreateBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string; color?: string }) =>
      boardsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.boards }),
  });
}

export function useDeleteBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => boardsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.boards }),
  });
}

export function useUpdateBoard(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<{ name: string; description: string; color: string }>) =>
      boardsApi.update(boardId, body),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: queryKeys.boards });
      qc.setQueryData<Board | undefined>(queryKeys.board(boardId), (old) =>
        old ? { ...old, ...updated } : old,
      );
    },
  });
}

export function useAddMember(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { username?: string; email?: string; role?: 'ADMIN' | 'MEMBER' }) =>
      boardsApi.addMember(boardId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useRemoveMember(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => boardsApi.removeMember(boardId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useCreateTask(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTaskBody) => tasksApi.create(boardId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useUpdateTask(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, body }: { taskId: string; body: Partial<CreateTaskBody> }) =>
      tasksApi.update(taskId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useDeleteTask(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => tasksApi.remove(taskId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useMoveTask(boardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status, position }: { taskId: string; status: TaskStatus; position: number }) =>
      tasksApi.move(taskId, { status, position }),
    onMutate: async ({ taskId, status, position }) => {
      await qc.cancelQueries({ queryKey: queryKeys.board(boardId) });
      const prev = qc.getQueryData<Board>(queryKeys.board(boardId));
      if (!prev) return { prev };

      const next: Board = {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status, position } : t,
        ),
      };
      qc.setQueryData(queryKeys.board(boardId), next);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.board(boardId), ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.board(boardId) }),
  });
}

export function useCreateComment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => commentsApi.create(taskId, { body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.comments(taskId) }),
  });
}

export function useDeleteComment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => commentsApi.remove(commentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.comments(taskId) }),
  });
}

export function useReactToComment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, emoji }: { commentId: string; emoji: string }) =>
      commentsApi.react(commentId, emoji),
    onSuccess: (updated) => {
      qc.setQueryData<Comment[] | undefined>(queryKeys.comments(taskId), (old) =>
        old ? old.map((c) => (c.id === updated.id ? updated : c)) : old,
      );
    },
  });
}

// ---------- notifications ----------

export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: () => notifsApi.list(),
    refetchInterval: 60_000,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.notificationsUnread,
    queryFn: () => notifsApi.unreadCount(),
    refetchInterval: 30_000,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notifsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
      qc.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
    },
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notifsApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
      qc.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
    },
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notifsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
      qc.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
    },
  });
}

// ---------- activity ----------

export function useTaskActivity(taskId: string | null) {
  return useQuery({
    queryKey: queryKeys.activityTask(taskId ?? ''),
    queryFn: () => activityApi.forTask(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useBoardActivity(boardId: string | null) {
  return useQuery({
    queryKey: queryKeys.activityBoard(boardId ?? ''),
    queryFn: () => activityApi.forBoard(boardId!),
    enabled: Boolean(boardId),
  });
}

// ---------- attachments ----------

export function useAttachments(taskId: string | null) {
  return useQuery({
    queryKey: queryKeys.attachments(taskId ?? ''),
    queryFn: () => attachmentsApi.list(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useUploadAttachment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(taskId, file),
    onSuccess: (created) => {
      qc.setQueryData<Attachment[] | undefined>(queryKeys.attachments(taskId), (old) =>
        old ? [created, ...old] : [created],
      );
      qc.invalidateQueries({ queryKey: ['boards'] });
    },
  });
}

export function useDeleteAttachment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attachmentsApi.remove(id),
    onSuccess: (_data, id) => {
      qc.setQueryData<Attachment[] | undefined>(queryKeys.attachments(taskId), (old) =>
        old ? old.filter((a) => a.id !== id) : old,
      );
      qc.invalidateQueries({ queryKey: ['boards'] });
    },
  });
}

// ---------- stats ----------

export function useMyStats() {
  return useQuery({ queryKey: queryKeys.statsMe, queryFn: () => statsApi.me() });
}

export function useBoardStats(boardId: string | null) {
  return useQuery({
    queryKey: queryKeys.statsBoard(boardId ?? ''),
    queryFn: () => statsApi.board(boardId!),
    enabled: Boolean(boardId),
  });
}

// ---------- admin ----------

export function useAdminStats() {
  return useQuery({ queryKey: queryKeys.adminStats, queryFn: () => adminApi.stats() });
}

export function useAdminUsers(q: string, skip: number, take = 50) {
  return useQuery({
    queryKey: queryKeys.adminUsers(q, skip),
    queryFn: () => adminApi.users({ q: q || undefined, skip, take }),
    placeholderData: (prev) => prev,
  });
}

export function useAdminBoards(skip: number, take = 50) {
  return useQuery({
    queryKey: queryKeys.adminBoards(skip),
    queryFn: () => adminApi.boards({ skip, take }),
    placeholderData: (prev) => prev,
  });
}

export function useAdminSetRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; role: SystemRole }) => adminApi.setRole(vars.id, vars.role),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useAdminDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

// ---------- AI ----------

export function useAiStatus() {
  return useQuery({
    queryKey: ['ai', 'status'],
    queryFn: () => aiApi.status(),
    staleTime: 5 * 60_000,
  });
}

export function useBoardSummary(boardId: string) {
  return useMutation({
    mutationFn: (opts: { force?: boolean } = {}) => aiApi.summarize(boardId, opts.force ?? false),
  });
}
