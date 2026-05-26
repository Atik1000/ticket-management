import { Injectable, NotFoundException } from '@nestjs/common';
import { ActivityType, NotificationType, Prisma, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
    private readonly notifications: NotificationsService,
    private readonly gateway: RealtimeGateway,
  ) {}

  async listForBoard(userId: string, boardId: string, query: ListTasksQueryDto = {}) {
    await this.boards.assertMembership(boardId, userId);

    const where: Prisma.TaskWhereInput = { boardId };

    if (query.q) {
      const term = query.q.trim();
      if (term) {
        where.OR = [
          { title: { contains: term, mode: 'insensitive' } },
          { description: { contains: term, mode: 'insensitive' } },
        ];
      }
    }
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.assignee) {
      if (query.assignee === 'unassigned') where.assigneeId = null;
      else if (query.assignee === 'me') where.assigneeId = userId;
      else where.assigneeId = query.assignee;
    }
    if (query.label) where.labels = { has: query.label };

    const order: Prisma.SortOrder = query.order === 'desc' ? 'desc' : 'asc';
    const orderBy: Prisma.TaskOrderByWithRelationInput[] = (() => {
      switch (query.sort) {
        case 'priority':
          return [{ priority: order }, { position: 'asc' }];
        case 'dueDate':
          return [{ dueDate: order }, { position: 'asc' }];
        case 'createdAt':
          return [{ createdAt: order }];
        case 'updatedAt':
          return [{ updatedAt: order }];
        case 'title':
          return [{ title: order }];
        case 'position':
        default:
          return [{ status: 'asc' }, { position: 'asc' }];
      }
    })();

    return this.prisma.task.findMany({
      where,
      orderBy,
      include: {
        assignee: { select: { id: true, username: true, profile: true } },
        reporter: { select: { id: true, username: true, profile: true } },
        _count: { select: { comments: true, attachments: true } },
      },
    });
  }

  async create(userId: string, boardId: string, dto: CreateTaskDto) {
    await this.boards.assertMembership(boardId, userId);

    if (dto.assigneeId) await this.boards.assertMembership(boardId, dto.assigneeId);

    const last = await this.prisma.task.findFirst({
      where: { boardId, status: dto.status ?? TaskStatus.PENDING },
      orderBy: { position: 'desc' },
      select: { position: true },
    });

    const task = await this.prisma.task.create({
      data: {
        boardId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        status: dto.status ?? TaskStatus.PENDING,
        assigneeId: dto.assigneeId,
        reporterId: userId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        labels: dto.labels ?? [],
        position: (last?.position ?? -1) + 1,
      },
      include: {
        assignee: { select: { id: true, username: true, profile: true } },
        reporter: { select: { id: true, username: true, profile: true } },
        _count: { select: { comments: true, attachments: true } },
      },
    });

    await this.prisma.activityLog.create({
      data: { boardId, taskId: task.id, actorId: userId, type: ActivityType.TASK_CREATED, metadata: { title: task.title } },
    });

    if (task.assigneeId && task.assigneeId !== userId) {
      await this.notifications.create({
        type: NotificationType.TASK_ASSIGNED,
        recipientId: task.assigneeId,
        actorId: userId,
        taskId: task.id,
        boardId,
        message: `You were assigned to "${task.title}"`,
      });
    }

    this.gateway.emitToBoard(boardId, 'task:created', task);
    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    if (dto.assigneeId) await this.boards.assertMembership(task.boardId, dto.assigneeId);

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.assigneeId !== undefined ? { assigneeId: dto.assigneeId } : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(dto.dueDate) : null } : {}),
        ...(dto.labels !== undefined ? { labels: dto.labels } : {}),
      },
      include: {
        assignee: { select: { id: true, username: true, profile: true } },
        reporter: { select: { id: true, username: true, profile: true } },
        _count: { select: { comments: true, attachments: true } },
      },
    });

    await this.prisma.activityLog.create({
      data: { boardId: task.boardId, taskId: task.id, actorId: userId, type: ActivityType.TASK_UPDATED, metadata: dto as any },
    });

    if (dto.assigneeId && dto.assigneeId !== task.assigneeId && dto.assigneeId !== userId) {
      await this.notifications.create({
        type: NotificationType.TASK_ASSIGNED,
        recipientId: dto.assigneeId,
        actorId: userId,
        taskId: task.id,
        boardId: task.boardId,
        message: `You were assigned to "${updated.title}"`,
      });
    }

    this.gateway.emitToBoard(task.boardId, 'task:updated', updated);
    return updated;
  }

  async move(userId: string, taskId: string, dto: MoveTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: { status: dto.status, position: dto.position },
    });

    await this.prisma.activityLog.create({
      data: {
        boardId: task.boardId,
        taskId: task.id,
        actorId: userId,
        type: ActivityType.TASK_MOVED,
        metadata: { from: task.status, to: dto.status, position: dto.position },
      },
    });

    if (dto.status === TaskStatus.COMPLETE && task.status !== TaskStatus.COMPLETE) {
      if (task.reporterId && task.reporterId !== userId) {
        await this.notifications.create({
          type: NotificationType.TASK_COMPLETED,
          recipientId: task.reporterId,
          actorId: userId,
          taskId: task.id,
          boardId: task.boardId,
          message: `"${task.title}" was marked complete`,
        });
      }
    } else if (task.assigneeId && task.assigneeId !== userId) {
      await this.notifications.create({
        type: NotificationType.TASK_MOVED,
        recipientId: task.assigneeId,
        actorId: userId,
        taskId: task.id,
        boardId: task.boardId,
        message: `"${task.title}" moved to ${dto.status}`,
      });
    }

    this.gateway.emitToBoard(task.boardId, 'task:moved', {
      id: taskId,
      boardId: task.boardId,
      status: updated.status,
      position: updated.position,
      from: task.status,
    });
    return updated;
  }

  async remove(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    await this.prisma.task.delete({ where: { id: taskId } });
    await this.prisma.activityLog.create({
      data: { boardId: task.boardId, actorId: userId, type: ActivityType.TASK_DELETED, metadata: { title: task.title } },
    });

    this.gateway.emitToBoard(task.boardId, 'task:deleted', { id: taskId, boardId: task.boardId });
    return { deleted: true };
  }
}
