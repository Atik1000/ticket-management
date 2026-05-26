'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useShortcuts } from '../store/shortcuts';
import { useTheme } from '../store/theme';

function isTypingIn(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

/**
 * Global shortcut handler. Mounted once at the AppShell level.
 *
 *   ?  — show shortcut help
 *   c  — new task (on a board page)
 *   g d — go to dashboard
 *   g a — go to admin
 *   g s — go to settings
 *   t  — toggle theme
 *   Esc — close help (modals close themselves)
 */
export function useGlobalShortcuts() {
  const router = useRouter();
  const openHelp = useShortcuts((s) => s.openHelp);
  const closeHelp = useShortcuts((s) => s.closeHelp);
  const triggerNewTask = useShortcuts((s) => s.triggerNewTask);
  const toggleTheme = useTheme((s) => s.toggle);

  useEffect(() => {
    let lastG = 0;

    function onKey(e: KeyboardEvent) {
      if (isTypingIn(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        openHelp();
        return;
      }
      if (e.key === 'Escape') {
        closeHelp();
        return;
      }
      if (e.key === 'c') {
        triggerNewTask();
        return;
      }
      if (e.key === 't') {
        toggleTheme();
        return;
      }
      if (e.key === 'g') {
        lastG = Date.now();
        return;
      }
      if (Date.now() - lastG < 800) {
        lastG = 0;
        switch (e.key) {
          case 'd':
            router.push('/dashboard');
            return;
          case 'a':
            router.push('/admin');
            return;
          case 's':
            router.push('/settings');
            return;
        }
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router, openHelp, closeHelp, triggerNewTask, toggleTheme]);
}
