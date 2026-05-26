'use client';

import { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { TaskCard } from './task-card';
import { KanbanColumn, type ColumnDef } from './kanban-column';
import { useMoveTask } from '../../lib/hooks/queries';
import type { Task, TaskStatus } from '../../lib/types';

const COLUMNS: ColumnDef[] = [
  { key: 'PENDING',   label: 'Pending',   accent: 'bg-slate-400',   ring: 'ring-slate-400' },
  { key: 'ONGOING',   label: 'Ongoing',   accent: 'bg-blue-500',    ring: 'ring-blue-500' },
  { key: 'SUBMITTED', label: 'Submitted', accent: 'bg-amber-500',   ring: 'ring-amber-500' },
  { key: 'COMPLETE',  label: 'Complete',  accent: 'bg-emerald-500', ring: 'ring-emerald-500' },
];

export function KanbanBoard({
  boardId,
  tasks,
  onAdd,
  onOpen,
}: {
  boardId: string;
  tasks: Task[];
  onAdd: (status: TaskStatus) => void;
  onOpen: (task: Task) => void;
}) {
  const [active, setActive] = useState<Task | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const move = useMoveTask(boardId);

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { PENDING: [], ONGOING: [], SUBMITTED: [], COMPLETE: [] };
    for (const t of tasks) map[t.status]?.push(t);
    for (const k of Object.keys(map) as TaskStatus[]) {
      map[k].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [tasks]);

  function onDragStart(e: DragStartEvent) {
    const task = tasks.find((t) => t.id === e.active.id);
    setActive(task ?? null);
  }

  function onDragEnd(e: DragEndEvent) {
    setActive(null);
    const activeId = e.active.id as string;
    const overId = e.over?.id as string | undefined;
    if (!overId) return;

    const dragged = tasks.find((t) => t.id === activeId);
    if (!dragged) return;

    const overTask = tasks.find((t) => t.id === overId);
    const targetStatus: TaskStatus = overTask ? overTask.status : (overId as TaskStatus);

    const destCol = grouped[targetStatus].filter((t) => t.id !== activeId);
    let position: number;
    if (overTask) {
      const idx = destCol.findIndex((t) => t.id === overTask.id);
      position = idx === -1 ? destCol.length : idx;
    } else {
      position = destCol.length;
    }

    if (dragged.status === targetStatus && dragged.position === position) return;

    move.mutate({ taskId: activeId, status: targetStatus, position });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActive(null)}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.key}
            column={col}
            tasks={grouped[col.key]}
            onAdd={onAdd}
            onOpen={onOpen}
          />
        ))}
      </div>
      <DragOverlay>{active && <TaskCard task={active} dragging />}</DragOverlay>
    </DndContext>
  );
}
