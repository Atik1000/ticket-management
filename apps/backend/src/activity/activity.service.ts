import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';

@Injectable()
export class ActivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
  ) {}

  async listForBoard(userId: string, boardId: string, take = 50) {
    await this.boards.assertMembership(boardId, userId);
    return this.prisma.activityLog.findMany({
      where: { boardId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 100),
      include: {
        actor: { select: { id: true, username: true, profile: true } },
        task: { select: { id: true, title: true } },
      },
    });
  }

  async listForTask(userId: string, taskId: string, take = 50) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);
    return this.prisma.activityLog.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 100),
      include: {
        actor: { select: { id: true, username: true, profile: true } },
      },
    });
  }
}
