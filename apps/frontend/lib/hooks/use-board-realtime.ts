'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from '../socket';
import { queryKeys } from './queries';
import { usePresenceStore } from '../store/presence';
import type { Attachment, Board, Comment, Task } from '../types';

/**
 * Joins the WebSocket board room and keeps the board cache in sync.
 * Handles task created/updated/moved/deleted + comment created/deleted +
 * reactions, member/board events, attachments, and presence.
 */
export function useBoardRealtime(boardId: string | undefined) {
  const qc = useQueryClient();
  const setPresence = usePresenceStore((s) => s.setBoard);
  const clearPresence = usePresenceStore((s) => s.clearBoard);

  useEffect(() => {
    if (!boardId) return;
    const socket = getSocket();
    if (!socket) return;

    const join = () => {
      socket.emit('board:join', { boardId }, (ack: { ok: boolean; online?: string[] }) => {
        if (ack?.ok && ack.online) setPresence(boardId, ack.online);
      });
    };

    if (socket.connected) join();
    socket.on('connect', join);

    const onTaskCreated = (task: Task) => {
      qc.setQueryData<Board | undefined>(queryKeys.board(boardId), (old) => {
        if (!old || old.tasks.some((t) => t.id === task.id)) return old;
        return { ...old, tasks: [...old.tasks, task] };
      });
    };

    const onTaskUpdated = (task: Task) => {
      qc.setQueryData<Board | undefined>(queryKeys.board(boardId), (old) =>
        old ? { ...old, tasks: old.tasks.map((t) => (t.id === task.id ? { ...t, ...task } : t)) } : old,
      );
    };

    const onTaskMoved = (payload: { id: string; status: Task['status']; position: number }) => {
      qc.setQueryData<Board | undefined>(queryKeys.board(boardId), (old) =>
        old
          ? {
              ...old,
              tasks: old.tasks.map((t) =>
                t.id === payload.id ? { ...t, status: payload.status, position: payload.position } : t,
              ),
            }
          : old,
      );
    };

    const onTaskDeleted = (payload: { id: string }) => {
      qc.setQueryData<Board | undefined>(queryKeys.board(boardId), (old) =>
        old ? { ...old, tasks: old.tasks.filter((t) => t.id !== payload.id) } : old,
      );
    };

    const onCommentCreated = (comment: Comment) => {
      qc.setQueryData<Comment[] | undefined>(queryKeys.comments(comment.taskId), (old) => {
        if (!old || old.some((c) => c.id === comment.id)) return old;
        return [...old, comment];
      });
      qc.invalidateQueries({ queryKey: queryKeys.board(boardId) });
    };

    const onCommentDeleted = (payload: { id: string; taskId: string }) => {
      qc.setQueryData<Comment[] | undefined>(queryKeys.comments(payload.taskId), (old) =>
        old ? old.filter((c) => c.id !== payload.id) : old,
      );
    };

    const onReactionChanged = (payload: { taskId: string; comment: Comment }) => {
      if (!payload.comment) return;
      qc.setQueryData<Comment[] | undefined>(queryKeys.comments(payload.taskId), (old) =>
        old ? old.map((c) => (c.id === payload.comment.id ? payload.comment : c)) : old,
      );
    };

    const onMemberChange = () => {
      qc.invalidateQueries({ queryKey: queryKeys.board(boardId) });
    };

    const onBoardUpdated = () => {
      qc.invalidateQueries({ queryKey: queryKeys.board(boardId) });
      qc.invalidateQueries({ queryKey: queryKeys.boards });
    };

    const onAttachmentCreated = (a: Attachment) => {
      qc.setQueryData<Attachment[] | undefined>(queryKeys.attachments(a.taskId), (old) => {
        if (!old || old.some((x) => x.id === a.id)) return old;
        return [a, ...old];
      });
      qc.invalidateQueries({ queryKey: queryKeys.board(boardId) });
    };

    const onAttachmentDeleted = (payload: { id: string; taskId: string }) => {
      qc.setQueryData<Attachment[] | undefined>(queryKeys.attachments(payload.taskId), (old) =>
        old ? old.filter((a) => a.id !== payload.id) : old,
      );
      qc.invalidateQueries({ queryKey: queryKeys.board(boardId) });
    };

    const onPresence = (payload: { boardId: string; online: string[] }) => {
      if (payload.boardId === boardId) setPresence(boardId, payload.online);
    };

    socket.on('task:created', onTaskCreated);
    socket.on('task:updated', onTaskUpdated);
    socket.on('task:moved', onTaskMoved);
    socket.on('task:deleted', onTaskDeleted);
    socket.on('comment:created', onCommentCreated);
    socket.on('comment:deleted', onCommentDeleted);
    socket.on('reaction:added', onReactionChanged);
    socket.on('reaction:removed', onReactionChanged);
    socket.on('attachment:created', onAttachmentCreated);
    socket.on('attachment:deleted', onAttachmentDeleted);
    socket.on('member:added', onMemberChange);
    socket.on('member:removed', onMemberChange);
    socket.on('board:updated', onBoardUpdated);
    socket.on('presence:update', onPresence);

    return () => {
      socket.emit('board:leave', { boardId });
      clearPresence(boardId);
      socket.off('connect', join);
      socket.off('task:created', onTaskCreated);
      socket.off('task:updated', onTaskUpdated);
      socket.off('task:moved', onTaskMoved);
      socket.off('task:deleted', onTaskDeleted);
      socket.off('comment:created', onCommentCreated);
      socket.off('comment:deleted', onCommentDeleted);
      socket.off('reaction:added', onReactionChanged);
      socket.off('reaction:removed', onReactionChanged);
      socket.off('attachment:created', onAttachmentCreated);
      socket.off('attachment:deleted', onAttachmentDeleted);
      socket.off('member:added', onMemberChange);
      socket.off('member:removed', onMemberChange);
      socket.off('board:updated', onBoardUpdated);
      socket.off('presence:update', onPresence);
    };
  }, [boardId, qc, setPresence, clearPresence]);
}
