'use client';

import { useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { RefreshCcw, Sparkles } from 'lucide-react';
import { Modal } from '../ui/modal';
import { Button } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { useAiStatus, useBoardSummary } from '../../lib/hooks/queries';

export function SummaryModal({
  open,
  onClose,
  boardId,
}: {
  open: boolean;
  onClose: () => void;
  boardId: string;
}) {
  const status = useAiStatus();
  const summary = useBoardSummary(boardId);

  useEffect(() => {
    if (open && status.data?.configured && !summary.data && !summary.isPending && !summary.error) {
      summary.mutate({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, status.data?.configured]);

  useEffect(() => {
    if (!open) summary.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand" /> Board summary
        </span>
      }
      size="lg"
      footer={
        <>
          {summary.data && (
            <span className="mr-auto text-xs text-slate-500">
              Generated {formatDistanceToNow(new Date(summary.data.generatedAt), { addSuffix: true })}
              {summary.data.cached ? ' · cached' : ''}
            </span>
          )}
          <Button
            variant="outline"
            onClick={() => summary.mutate({ force: true })}
            loading={summary.isPending}
            disabled={!status.data?.configured}
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Regenerate
          </Button>
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      {status.isLoading ? (
        <div className="flex justify-center py-6"><Spinner /></div>
      ) : !status.data?.configured ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <p className="font-semibold">AI summary is not enabled.</p>
          <p className="mt-1">
            Set <code className="rounded bg-slate-200 px-1 py-0.5 text-xs dark:bg-slate-700">ANTHROPIC_API_KEY</code> on
            the backend and restart it to enable LLM-generated board summaries.
          </p>
        </div>
      ) : summary.isPending && !summary.data ? (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-slate-500">
          <Spinner className="h-6 w-6" />
          Generating summary…
        </div>
      ) : summary.error ? (
        <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          {(summary.error as Error).message}
        </div>
      ) : summary.data ? (
        <Markdown text={summary.data.summary} />
      ) : null}
    </Modal>
  );
}

/**
 * Minimal markdown renderer — supports headings (## / ###), bullet lists, bold (**x**),
 * inline code (`x`), and paragraphs. Enough for our LLM output, no extra deps.
 */
function Markdown({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split('\n');
  let list: string[] = [];
  let para: string[] = [];

  const flushList = () => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={blocks.length} className="ml-5 list-disc space-y-1 text-sm text-slate-700 dark:text-slate-300">
        {list.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  const flushPara = () => {
    if (para.length === 0) return;
    blocks.push(
      <p key={blocks.length} className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {renderInline(para.join(' '))}
      </p>,
    );
    para = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushList();
      flushPara();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      flushPara();
      blocks.push(
        <h4 key={blocks.length} className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {renderInline(line.slice(4))}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      flushList();
      flushPara();
      blocks.push(
        <h3 key={blocks.length} className="mt-4 text-base font-bold text-slate-900 dark:text-slate-50">
          {renderInline(line.slice(3))}
        </h3>,
      );
    } else if (/^\s*[-*]\s+/.test(line)) {
      flushPara();
      list.push(line.replace(/^\s*[-*]\s+/, ''));
    } else {
      flushList();
      para.push(line);
    }
  }
  flushList();
  flushPara();

  return <div className="space-y-3">{blocks}</div>;
}

function renderInline(text: string): React.ReactNode {
  // bold **x** and inline code `x`
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text))) {
    if (m.index > lastIndex) parts.push(text.slice(lastIndex, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={i++}>{token.slice(2, -2)}</strong>);
    } else {
      parts.push(
        <code key={i++} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = m.index + token.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}
