import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';

/**
 * Minimal, safe markdown renderer for comments.
 * Supports:
 *  - bold (**text** or __text__)
 *  - italic (*text* or _text_)
 *  - inline code (`code`)
 *  - links ([text](url))
 *  - autolinked URLs
 *  - @mentions → linked to /u/<username> (placeholder)
 *  - code fences (```lang\n…```)
 *  - blockquotes (> )
 *  - bullet lists (- / * )
 *
 * We deliberately do NOT inject raw HTML; everything is rendered through React
 * elements, which means script injection from user content is impossible.
 */
export function renderMarkdown(input: string): ReactNode {
  if (!input) return null;

  const blocks: ReactNode[] = [];
  const lines = input.replace(/\r\n/g, '\n').split('\n');

  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code fence
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const buffer: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        buffer.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing ```
      blocks.push(
        <pre
          key={`b${key++}`}
          className="my-2 overflow-x-auto rounded-md bg-slate-900 px-3 py-2 text-xs text-slate-100 dark:bg-black/50"
        >
          <code data-lang={lang || undefined}>{buffer.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const buffer: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        buffer.push(lines[i].slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`b${key++}`}
          className="my-2 border-l-2 border-slate-300 pl-3 italic text-slate-600 dark:border-slate-600 dark:text-slate-400"
        >
          {renderInline(buffer.join('\n'))}
        </blockquote>,
      );
      continue;
    }

    // List
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`b${key++}`} className="my-2 list-disc space-y-0.5 pl-5">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph (collect consecutive non-empty lines)
    if (line.trim() === '') {
      i++;
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].startsWith('```') && !lines[i].startsWith('> ') && !/^\s*[-*]\s+/.test(lines[i])) {
      paragraph.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`b${key++}`} className="my-1 whitespace-pre-wrap leading-relaxed">
        {renderInline(paragraph.join('\n'))}
      </p>,
    );
  }

  return <>{blocks}</>;
}

const INLINE_RE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)\s]+\)|@[A-Za-z0-9_-]{3,30}|https?:\/\/[^\s)]+)/g;

function renderInline(text: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(INLINE_RE)) {
    const start = match.index ?? 0;
    if (start > last) out.push(<Fragment key={key++}>{text.slice(last, start)}</Fragment>);
    const token = match[0];

    if (token.startsWith('`') && token.endsWith('`')) {
      out.push(
        <code
          key={key++}
          className="rounded bg-slate-200 px-1 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-700 dark:text-slate-100"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      out.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if ((token.startsWith('*') && token.endsWith('*')) || (token.startsWith('_') && token.endsWith('_'))) {
      out.push(<em key={key++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('[')) {
      const m = token.match(/\[([^\]]+)\]\(([^)\s]+)\)/);
      if (m) {
        out.push(
          <a key={key++} href={m[2]} target="_blank" rel="noreferrer" className="text-brand underline hover:no-underline">
            {m[1]}
          </a>,
        );
      } else {
        out.push(<Fragment key={key++}>{token}</Fragment>);
      }
    } else if (token.startsWith('@')) {
      const username = token.slice(1);
      out.push(
        <Link
          key={key++}
          href={`/u/${username}`}
          className="rounded bg-brand/10 px-1 font-medium text-brand hover:bg-brand/20"
        >
          @{username}
        </Link>,
      );
    } else if (/^https?:\/\//.test(token)) {
      out.push(
        <a key={key++} href={token} target="_blank" rel="noreferrer" className="text-brand underline hover:no-underline">
          {token}
        </a>,
      );
    }
    last = start + token.length;
  }
  if (last < text.length) out.push(<Fragment key={key++}>{text.slice(last)}</Fragment>);
  return out;
}
