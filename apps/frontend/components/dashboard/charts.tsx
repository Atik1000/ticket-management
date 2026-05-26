'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import type { DayBucket, TaskStatus } from '../../lib/types';

const STATUS_COLORS: Record<TaskStatus, string> = {
  PENDING: '#94a3b8',
  ONGOING: '#3b82f6',
  SUBMITTED: '#f59e0b',
  COMPLETE: '#10b981',
};

const STATUS_ORDER: TaskStatus[] = ['PENDING', 'ONGOING', 'SUBMITTED', 'COMPLETE'];

export function CompletionTrend({ data, label = 'Completed' }: { data: DayBucket[]; label?: string }) {
  const formatted = data.map((d) => ({ ...d, day: format(parseISO(d.date), 'MMM d') }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              fontSize: 12,
            }}
            formatter={(v: number) => [v, label]}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#6366f1"
            strokeWidth={2}
            fill="url(#trendGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusDonut({ counts }: { counts: Record<TaskStatus, number> }) {
  const data = STATUS_ORDER.map((k) => ({ name: k, value: counts[k] ?? 0 }));
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <div className="relative h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            innerRadius={60}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
            stroke="none"
          >
            {data.map((d) => (
              <Cell key={d.name} fill={STATUS_COLORS[d.name as TaskStatus]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              fontSize: 12,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-2xl font-bold">{total}</p>
        <p className="text-xs text-slate-500">tasks</p>
      </div>
    </div>
  );
}

export function StatusLegend({ counts }: { counts: Record<TaskStatus, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-2 text-xs">
      {STATUS_ORDER.map((k) => (
        <li key={k} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1 dark:bg-slate-800">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[k] }} />
            <span className="capitalize">{k.toLowerCase()}</span>
          </span>
          <span className="font-semibold">{counts[k] ?? 0}</span>
        </li>
      ))}
    </ul>
  );
}

export function PriorityBars({ counts }: { counts: Record<string, number> }) {
  const order = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const colors: Record<string, string> = {
    LOW: '#94a3b8',
    MEDIUM: '#3b82f6',
    HIGH: '#f59e0b',
    URGENT: '#ef4444',
  };
  const data = order.map((p) => ({ name: p, value: counts[p] ?? 0 }));
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              fontSize: 12,
            }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.name} fill={colors[d.name]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
