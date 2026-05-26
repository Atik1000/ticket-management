'use client';

import { create } from 'zustand';

export type ShortcutAction = 'new-task' | 'search-focus' | 'show-help';

interface ShortcutsState {
  helpOpen: boolean;
  newTaskHandler: (() => void) | null;
  openHelp: () => void;
  closeHelp: () => void;
  toggleHelp: () => void;
  registerNewTask: (fn: (() => void) | null) => void;
  triggerNewTask: () => void;
}

export const useShortcuts = create<ShortcutsState>((set, get) => ({
  helpOpen: false,
  newTaskHandler: null,
  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
  toggleHelp: () => set((s) => ({ helpOpen: !s.helpOpen })),
  registerNewTask: (fn) => set({ newTaskHandler: fn }),
  triggerNewTask: () => get().newTaskHandler?.(),
}));
