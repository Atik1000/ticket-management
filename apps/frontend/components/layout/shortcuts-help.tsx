'use client';

import { Modal } from '../ui/modal';
import { useShortcuts } from '../../lib/store/shortcuts';

const BINDINGS: Array<{ key: string[]; label: string }> = [
  { key: ['?'],          label: 'Show this help' },
  { key: ['c'],          label: 'Create a new task (on a board)' },
  { key: ['t'],          label: 'Toggle dark mode' },
  { key: ['g', 'd'],     label: 'Go to dashboard' },
  { key: ['g', 's'],     label: 'Go to settings' },
  { key: ['g', 'a'],     label: 'Go to admin' },
  { key: ['Esc'],        label: 'Close modal / dropdown' },
  { key: ['⌘ ⏎'],        label: 'Post comment (in a task)' },
];

export function ShortcutsHelp() {
  const open = useShortcuts((s) => s.helpOpen);
  const close = useShortcuts((s) => s.closeHelp);

  return (
    <Modal open={open} onClose={close} title="Keyboard shortcuts" size="md">
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {BINDINGS.map((b) => (
          <li key={b.label} className="flex items-center justify-between py-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">{b.label}</span>
            <span className="flex items-center gap-1">
              {b.key.map((k, i) => (
                <kbd
                  key={i}
                  className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {k}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-500">
        Shortcuts are disabled while typing in a text field.
      </p>
    </Modal>
  );
}
