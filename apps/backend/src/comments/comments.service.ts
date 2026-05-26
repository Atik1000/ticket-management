import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityType, NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateCommentDto } from './dto/create-comment.dto';
import { extractMentions } from './mentions.util';

const REACTION_INCLUDE = {
  author: { select: { id: true, username: true, profile: true } },
  reactions: {
    select: { id: true, emoji: true, userId: true, createdAt: true },
  },
} as const;

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
    private readonly notifications: NotificationsService,
    private readonly gateway: RealtimeGateway,
  ) {}

  async list(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    return this.prisma.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'asc' },
      include: REACTION_INCLUDE,
    });
  }

  async create(userId: string, taskId: string, dto: CreateCommentDto) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    const comment = await this.prisma.comment.create({
      data: { taskId, authorId: userId, body: dto.body },
      include: REACTION_INCLUDE,
    });

    await this.prisma.activityLog.create({
      data: {
        boardId: task.boardId,
        taskId,
        actorId: userId,
        type: ActivityType.COMMENT_ADDED,
        metadata: { commentId: comment.id },
      },
    });

    const notifyRecipients = new Set<string>();
    if (task.assigneeId && task.assigneeId !== userId) notifyRecipients.add(task.assigneeId);
    if (task.reporterId && task.reporterId !== userId) notifyRecipients.add(task.reporterId);

    // @mention notifications — only to users who are members of this board.
    const mentionedUsernames = extractMentions(dto.body);
    const mentionedUserIds = new Set<string>();
    if (mentionedUsernames.length > 0) {
      const users = await this.prisma.user.findMany({
        where: {
          username: { in: mentionedUsernames, mode: 'insensitive' },
          boardMemberships: { some: { boardId: task.boardId } },
        },
        select: { id: true, username: true },
      });
      for (const u of users) {
        if (u.id === userId) continue;
        mentionedUserIds.add(u.id);
        // Skip the generic COMMENT_ADDED ping if we're already mentioning them.
        notifyRecipients.delete(u.id);
        await this.notifications.create({
          type: NotificationType.MENTIONED,
          recipientId: u.id,
          actorId: userId,
          taskId,
          boardId: task.boardId,
          message: `You were mentioned on "${task.title}"`,
        });
      }
    }

    for (const recipientId of notifyRecipients) {
      await this.notifications.create({
        type: NotificationType.COMMENT_ADDED,
        recipientId,
        actorId: userId,
        taskId,
        boardId: task.boardId,
        message: `New comment on "${task.title}"`,
      });
    }

    this.gateway.emitToBoard(task.boardId, 'comment:created', comment);
    return comment;
  }

  async remove(userId: string, commentId: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      include: { task: true },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    if (comment.authorId !== userId) {
      const member = await this.boards.assertMembership(comment.task.boardId, userId);
      if (member.role === 'MEMBER') {
        throw new ForbiddenException('You can only delete your own comments');
      }
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    await this.prisma.activityLog.create({
      data: {
        boardId: comment.task.boardId,
        taskId: comment.taskId,
        actorId: userId,
        type: ActivityType.COMMENT_DELETED,
        metadata: { commentId },
      },
    });

    this.gateway.emitToBoard(comment.task.boardId, 'comment:deleted', {
      id: commentId,
      taskId: comment.taskId,
    });
    return { deleted: true };
  }

  /**
   * Toggle a reaction. If the (commentId, userId, emoji) tuple exists it is removed;
   * otherwise it is created. Returns the freshly loaded comment with all reactions.
   */
  async toggleReaction(userId: string, commentId: string, emoji: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      include: { task: { select: { id: true, boardId: true } } },
    });
    if (!comment) throw new NotFoundException('Comment not found');
    await this.boards.assertMembership(comment.task.boardId, userId);

    const existing = await this.prisma.commentReaction.findUnique({
      where: { commentId_userId_emoji: { commentId, userId, emoji } },
    });

    let action: 'added' | 'removed';
    if (existing) {
      await this.prisma.commentReaction.delete({ where: { id: existing.id } });
      action = 'removed';
    } else {
      await this.prisma.commentReaction.create({
        data: { commentId, userId, emoji },
      });
      action = 'added';
    }

    const updated = await this.prisma.comment.findUnique({
      where: { id: commentId },
      include: REACTION_INCLUDE,
    });

    this.gateway.emitToBoard(comment.task.boardId, action === 'added' ? 'reaction:added' : 'reaction:removed', {
      commentId,
      taskId: comment.taskId,
      userId,
      emoji,
      comment: updated,
    });

    return updated;
  }
}
