'use client';

import { create } from 'zustand';

interface PresenceState {
  /** boardId -> set of online user IDs */
  byBoard: Record<string, string[]>;
  setBoard: (boardId: string, online: string[]) => void;
  clearBoard: (boardId: string) => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  byBoard: {},
  setBoard: (boardId, online) =>
    set((s) => ({ byBoard: { ...s.byBoard, [boardId]: online } })),
  clearBoard: (boardId) =>
    set((s) => {
      const next = { ...s.byBoard };
      delete next[boardId];
      return { byBoard: next };
    }),
}));

export function useOnlineSet(boardId: string | undefined): Set<string> {
  const list = usePresenceStore((s) => (boardId ? s.byBoard[boardId] : undefined));
  return new Set(list ?? []);
}
