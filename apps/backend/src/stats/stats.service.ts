import { Injectable } from '@nestjs/common';
import { TaskStatus, TaskPriority } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';

@Injectable()
export class StatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
  ) {}

  async forMe(userId: string) {
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [assignedCounts, reportedCount, boardsCount, dueSoon, recentDone] = await Promise.all([
      this.prisma.task.groupBy({
        by: ['status'],
        where: { assigneeId: userId },
        _count: { _all: true },
      }),
      this.prisma.task.count({ where: { reporterId: userId } }),
      this.prisma.boardMember.count({ where: { userId } }),
      this.prisma.task.findMany({
        where: {
          assigneeId: userId,
          status: { not: TaskStatus.COMPLETE },
          dueDate: { gte: now, lte: weekFromNow },
        },
        orderBy: { dueDate: 'asc' },
        take: 10,
        include: {
          board: { select: { id: true, name: true, color: true } },
        },
      }),
      this.prisma.task.findMany({
        where: {
          assigneeId: userId,
          status: TaskStatus.COMPLETE,
          updatedAt: { gte: thirtyDaysAgo },
        },
        orderBy: { updatedAt: 'desc' },
        take: 30,
        select: { id: true, title: true, updatedAt: true },
      }),
    ]);

    const byStatus = Object.fromEntries(
      Object.values(TaskStatus).map((s) => [s, 0]),
    ) as Record<TaskStatus, number>;
    for (const row of assignedCounts) byStatus[row.status] = row._count._all;

    const trend = bucketByDay(recentDone.map((t) => t.updatedAt), 30);

    return {
      assigned: byStatus,
      totals: {
        assigned: Object.values(byStatus).reduce((a, b) => a + b, 0),
        reported: reportedCount,
        boards: boardsCount,
      },
      dueSoon,
      completionTrend: trend,
    };
  }

  async forBoard(userId: string, boardId: string) {
    await this.boards.assertMembership(boardId, userId);

    const [byStatus, byPriority, totals, recentlyCompleted] = await Promise.all([
      this.prisma.task.groupBy({
        by: ['status'],
        where: { boardId },
        _count: { _all: true },
      }),
      this.prisma.task.groupBy({
        by: ['priority'],
        where: { boardId },
        _count: { _all: true },
      }),
      this.prisma.task.count({ where: { boardId } }),
      this.prisma.task.findMany({
        where: {
          boardId,
          status: TaskStatus.COMPLETE,
          updatedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
        select: { updatedAt: true },
      }),
    ]);

    const status = Object.fromEntries(Object.values(TaskStatus).map((s) => [s, 0])) as Record<TaskStatus, number>;
    for (const row of byStatus) status[row.status] = row._count._all;

    const priority = Object.fromEntries(Object.values(TaskPriority).map((p) => [p, 0])) as Record<TaskPriority, number>;
    for (const row of byPriority) priority[row.priority] = row._count._all;

    return {
      total: totals,
      byStatus: status,
      byPriority: priority,
      completionTrend: bucketByDay(recentlyCompleted.map((t) => t.updatedAt), 30),
    };
  }
}

function bucketByDay(dates: Date[], days: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    buckets.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  const index = new Map(buckets.map((b, i) => [b.date, i]));
  for (const date of dates) {
    const key = new Date(date).toISOString().slice(0, 10);
    const i = index.get(key);
    if (i !== undefined) buckets[i].count++;
  }
  return buckets;
}
