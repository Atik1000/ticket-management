import { cn } from '../../lib/cn';

type Tone = 'slate' | 'blue' | 'amber' | 'emerald' | 'rose' | 'violet' | 'pink';

const tones: Record<Tone, string> = {
  slate:   'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  blue:    'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  amber:   'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  rose:    'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  violet:  'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
  pink:    'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
};

export function Badge({
  children,
  tone = 'slate',
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-none',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const PRIORITY_TONE: Record<string, Tone> = {
  LOW: 'slate',
  MEDIUM: 'blue',
  HIGH: 'amber',
  URGENT: 'rose',
};

export const STATUS_TONE: Record<string, Tone> = {
  PENDING: 'slate',
  ONGOING: 'blue',
  SUBMITTED: 'amber',
  COMPLETE: 'emerald',
};
