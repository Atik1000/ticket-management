'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from '../socket';
import { queryKeys } from './queries';
import type { Notification } from '../types';

/** Listens for notification:created events and updates the unread + list caches. */
export function useNotificationsRealtime() {
  const qc = useQueryClient();

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onCreated = (notif: Notification) => {
      qc.setQueryData<Notification[] | undefined>(queryKeys.notifications, (old) =>
        old ? [notif, ...old] : [notif],
      );
      qc.setQueryData<{ count: number } | undefined>(queryKeys.notificationsUnread, (old) => ({
        count: (old?.count ?? 0) + 1,
      }));
    };

    socket.on('notification:created', onCreated);
    return () => {
      socket.off('notification:created', onCreated);
    };
  }, [qc]);
}
