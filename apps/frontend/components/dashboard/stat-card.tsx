'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

export function StatCard({
  icon: Icon,
  label,
  value,
  tone = 'brand',
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  tone?: 'brand' | 'blue' | 'amber' | 'emerald' | 'rose';
  hint?: string;
}) {
  const tones = {
    brand: 'bg-brand/10 text-brand',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    rose: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className={cn('grid h-8 w-8 place-items-center rounded-lg', tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
