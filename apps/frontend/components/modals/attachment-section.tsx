'use client';

import { useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Download, File, Image as ImageIcon, Paperclip, Trash2, Upload } from 'lucide-react';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { resolveUploadUrl } from '../../lib/api';
import { useAttachments, useDeleteAttachment, useMe, useUploadAttachment } from '../../lib/hooks/queries';
import { cn } from '../../lib/cn';

function formatBytes(n?: number | null) {
  if (n == null) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function AttachmentSection({ taskId }: { taskId: string }) {
  const { data: me } = useMe();
  const { data: list, isLoading } = useAttachments(taskId);
  const upload = useUploadAttachment(taskId);
  const remove = useDeleteAttachment(taskId);

  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    for (const file of Array.from(files)) {
      try {
        await upload.mutateAsync(file);
      } catch (e: any) {
        setError(e.message);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex items-center justify-between gap-3 rounded-lg border-2 border-dashed px-4 py-3 text-sm transition',
          dragOver
            ? 'border-brand bg-brand/5'
            : 'border-slate-300 dark:border-slate-700',
        )}
      >
        <div className="flex items-center gap-2 text-slate-500">
          <Upload className="h-4 w-4" />
          {upload.isPending ? 'Uploading…' : 'Drop files here or'}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          loading={upload.isPending}
        >
          <Paperclip className="h-3.5 w-3.5" />
          Choose file
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {error && <div className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</div>}

      {isLoading ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : (
        <ul className="space-y-2">
          {list?.length === 0 && (
            <p className="py-4 text-center text-xs text-slate-400">No attachments yet.</p>
          )}
          {list?.map((a) => {
            const isImage = a.mimeType?.startsWith('image/');
            const url = resolveUploadUrl(a.url);
            const uploaderName = a.uploader.profile?.displayName ?? a.uploader.username ?? 'User';
            const canDelete = me?.id === a.uploaderId || me?.role === 'ADMIN';
            return (
              <li
                key={a.id}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 text-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800">
                  {isImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={url} alt={a.filename} className="h-full w-full object-cover" />
                  ) : isImage === false ? (
                    <File className="h-4 w-4" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate font-medium text-slate-800 hover:text-brand dark:text-slate-200"
                    title={a.filename}
                  >
                    {a.filename}
                  </a>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Avatar
                      name={uploaderName}
                      src={a.uploader.profile?.avatarUrl}
                      size="xs"
                    />
                    <span>{uploaderName}</span>
                    <span>·</span>
                    <span>{formatBytes(a.size)}</span>
                    <span>·</span>
                    <span>{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</span>
                  </div>
                </div>
                <a
                  href={url}
                  download={a.filename}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  aria-label="Download"
                  title="Download"
                >
                  <Download className="h-4 w-4" />
                </a>
                {canDelete && (
                  <button
                    onClick={() => {
                      if (confirm(`Delete "${a.filename}"?`)) remove.mutate(a.id);
                    }}
                    className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
