'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Input, Textarea, Label } from '../ui/input';
import { Select } from '../ui/select';
import { AssigneePicker } from './assignee-picker';
import { CommentThread } from './comment-thread';
import { ActivityTimeline } from './activity-timeline';
import { AttachmentSection } from './attachment-section';
import { useCreateTask, useDeleteTask, useUpdateTask } from '../../lib/hooks/queries';
import { cn } from '../../lib/cn';
import type { Member, Task, TaskPriority, TaskStatus } from '../../lib/types';

type Mode =
  | { kind: 'create'; status: TaskStatus; dueDate?: Date }
  | { kind: 'edit'; task: Task };

export function TaskModal({
  open,
  onClose,
  boardId,
  mode,
  members,
}: {
  open: boolean;
  onClose: () => void;
  boardId: string;
  mode: Mode | null;
  members: Member[];
}) {
  const create = useCreateTask(boardId);
  const update = useUpdateTask(boardId);
  const remove = useDeleteTask(boardId);

  const initial = mode?.kind === 'edit' ? mode.task : null;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? 'MEDIUM');
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? (mode?.kind === 'create' ? mode.status : 'PENDING'));
  const [assigneeId, setAssigneeId] = useState<string | null>(initial?.assigneeId ?? null);
  const [dueDate, setDueDate] = useState<string>(initial?.dueDate ? initial.dueDate.slice(0, 10) : '');
  const [labels, setLabels] = useState<string>((initial?.labels ?? []).join(', '));
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'comments' | 'attachments' | 'activity'>('comments');

  useEffect(() => {
    if (!open) return;
    if (mode?.kind === 'edit') {
      const t = mode.task;
      setTitle(t.title);
      setDescription(t.description ?? '');
      setPriority(t.priority);
      setStatus(t.status);
      setAssigneeId(t.assigneeId ?? null);
      setDueDate(t.dueDate ? t.dueDate.slice(0, 10) : '');
      setLabels((t.labels ?? []).join(', '));
    } else if (mode?.kind === 'create') {
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setStatus(mode.status);
      setAssigneeId(null);
      setDueDate(mode.dueDate ? mode.dueDate.toISOString().slice(0, 10) : '');
      setLabels('');
    }
    setError(null);
    setTab('comments');
  }, [open, mode]);

  if (!mode) return null;
  const isEdit = mode.kind === 'edit';

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const labelList = labels
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const body = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      status,
      assigneeId: assigneeId ?? undefined,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      labels: labelList,
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ taskId: (mode as any).task.id, body });
      } else {
        await create.mutateAsync(body);
      }
      onClose();
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function onDelete() {
    if (!isEdit) return;
    if (!confirm('Delete this task? This cannot be undone.')) return;
    try {
      await remove.mutateAsync((mode as any).task.id);
      onClose();
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'New task'}
      size="lg"
      footer={
        <>
          {isEdit && (
            <Button variant="ghost" onClick={onDelete} className="mr-auto text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950">
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={onSave}
            loading={create.isPending || update.isPending}
            disabled={!title.trim()}
          >
            {isEdit ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form onSubmit={onSave} className="space-y-4">
        <div>
          <Label>Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs to be done?"
            autoFocus
            required
          />
        </div>
        <div>
          <Label>Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add detail, links, acceptance criteria…"
            rows={4}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Status</Label>
            <Select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              <option value="PENDING">Pending</option>
              <option value="ONGOING">Ongoing</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="COMPLETE">Complete</option>
            </Select>
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>
          <div>
            <Label>Assignee</Label>
            <AssigneePicker members={members} value={assigneeId} onChange={setAssigneeId} />
          </div>
          <div>
            <Label>Due date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Labels (comma separated)</Label>
          <Input
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
            placeholder="design, backend, urgent"
          />
        </div>

        {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</div>}
      </form>

      {isEdit && (
        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-1 text-sm dark:bg-slate-800">
            {(['comments', 'attachments', 'activity'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  'rounded-md px-3 py-1 font-medium capitalize transition',
                  tab === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300',
                )}
              >
                {key}
              </button>
            ))}
          </div>
          {tab === 'comments' && <CommentThread taskId={(mode as any).task.id} />}
          {tab === 'attachments' && <AttachmentSection taskId={(mode as any).task.id} />}
          {tab === 'activity' && <ActivityTimeline taskId={(mode as any).task.id} />}
        </div>
      )}
    </Modal>
  );
}
