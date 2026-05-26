import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';

const MODEL = 'claude-haiku-4-5-20251001';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CachedSummary {
  text: string;
  generatedAt: number;
}

const SYSTEM_PROMPT = `You are an assistant inside a team task-management tool called Ticket Board.
A user has asked you to summarize the current state of one of their boards.

Write a concise, executive summary of the board. Output **markdown**.

Structure your response with these sections (use ## headings):
1. **Overview** — one sentence describing what this board is for and current health
2. **In flight** — what's actively in progress, with people and priorities
3. **Blockers & risks** — overdue tasks, urgent items, anything that needs attention
4. **Recently completed** — what shipped in the last week
5. **Suggested next steps** — 2–3 concrete recommendations

Be specific: use task titles, people names, and dates from the data. Don't restate the schema.
Don't invent data — if a section has nothing to report, say so briefly. Keep total length under ~250 words.`;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private client: Anthropic | null = null;
  private cache = new Map<string, CachedSummary>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
    private readonly config: ConfigService,
  ) {
    const key = this.config.get<string>('ANTHROPIC_API_KEY');
    if (key) {
      this.client = new Anthropic({ apiKey: key });
      this.logger.log(`AI summary enabled (${MODEL})`);
    } else {
      this.logger.log('AI summary disabled — no ANTHROPIC_API_KEY set');
    }
  }

  isConfigured() {
    return Boolean(this.client);
  }

  async summarizeBoard(userId: string, boardId: string, force = false) {
    await this.boards.assertMembership(boardId, userId);

    if (!this.client) {
      throw new ServiceUnavailableException(
        'AI summary is not configured. Set ANTHROPIC_API_KEY on the backend to enable.',
      );
    }

    const cached = this.cache.get(boardId);
    if (!force && cached && Date.now() - cached.generatedAt < CACHE_TTL_MS) {
      return { summary: cached.text, generatedAt: new Date(cached.generatedAt).toISOString(), cached: true };
    }

    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      include: {
        members: { include: { user: { select: { username: true, profile: true } } } },
        tasks: {
          include: {
            assignee: { select: { username: true, profile: true } },
            reporter: { select: { username: true } },
          },
          orderBy: [{ status: 'asc' }, { priority: 'desc' }],
        },
        activities: {
          include: { actor: { select: { username: true, profile: true } } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });

    if (!board) throw new ServiceUnavailableException('Board not found');

    const context = this.serializeBoard(board);

    const res = await this.client.messages.create({
      model: MODEL,
      max_tokens: 700,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: `Summarize the current state of this board. Today is ${new Date().toISOString().slice(0, 10)}.\n\n<board>\n${context}\n</board>`,
        },
      ],
    });

    const text = res.content
      .flatMap((c) => (c.type === 'text' ? [c.text] : []))
      .join('\n')
      .trim();

    this.cache.set(boardId, { text, generatedAt: Date.now() });
    return { summary: text, generatedAt: new Date().toISOString(), cached: false };
  }

  private serializeBoard(board: any): string {
    const lines: string[] = [];
    lines.push(`Name: ${board.name}`);
    if (board.description) lines.push(`Description: ${board.description}`);
    lines.push(`Members: ${board.members.length}`);
    lines.push('');
    lines.push(`## Tasks (${board.tasks.length})`);
    for (const t of board.tasks) {
      const assignee = t.assignee?.profile?.displayName ?? t.assignee?.username ?? 'unassigned';
      const due = t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : '—';
      lines.push(
        `- [${t.status}/${t.priority}] "${t.title}" · assignee=${assignee} · due=${due}`,
      );
      if (t.description) {
        const short = t.description.replace(/\s+/g, ' ').slice(0, 160);
        lines.push(`    ${short}`);
      }
    }
    lines.push('');
    lines.push(`## Recent activity (${board.activities.length})`);
    for (const a of board.activities.slice(0, 20)) {
      const who = a.actor?.profile?.displayName ?? a.actor?.username ?? 'someone';
      lines.push(`- ${new Date(a.createdAt).toISOString().slice(0, 10)} · ${who} · ${a.type}`);
    }
    return lines.join('\n');
  }
}
