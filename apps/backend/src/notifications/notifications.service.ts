import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { EmailService } from '../email/email.service';

export interface CreateNotificationInput {
  type: NotificationType;
  recipientId: string;
  actorId?: string | null;
  taskId?: string | null;
  boardId?: string | null;
  message: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: RealtimeGateway,
    private readonly email: EmailService,
  ) {}

  async create(input: CreateNotificationInput) {
    const notif = await this.prisma.notification.create({
      data: {
        type: input.type,
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        taskId: input.taskId ?? null,
        boardId: input.boardId ?? null,
        message: input.message,
      },
      include: {
        actor: { select: { id: true, username: true, profile: true } },
      },
    });
    this.gateway.emitToUser(input.recipientId, 'notification:created', notif);

    if (input.type === NotificationType.TASK_ASSIGNED) {
      this.sendAssignmentEmail(input.recipientId, input.message, input.taskId).catch((e) =>
        this.logger.warn(`Email send failed: ${(e as Error).message}`),
      );
    }
    return notif;
  }

  private async sendAssignmentEmail(recipientId: string, message: string, taskId?: string | null) {
    const recipient = await this.prisma.user.findUnique({
      where: { id: recipientId },
      select: { email: true, profile: { select: { displayName: true } } },
    });
    if (!recipient?.email) return;
    await this.email.send({
      to: recipient.email,
      subject: `[Ticket Board] ${message}`,
      text: `Hi ${recipient.profile?.displayName ?? ''}\n\n${message}\n\nTask ID: ${taskId ?? '—'}`,
    });
  }

  async list(userId: string, { take = 30, cursor }: { take?: number; cursor?: string } = {}) {
    const where: Prisma.NotificationWhereInput = { recipientId: userId };
    return this.prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 50),
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      include: {
        actor: { select: { id: true, username: true, profile: true } },
      },
    });
  }

  async unreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { recipientId: userId, read: false },
    });
    return { count };
  }

  async markRead(userId: string, id: string) {
    const n = await this.prisma.notification.findUnique({ where: { id } });
    if (!n) throw new NotFoundException('Notification not found');
    if (n.recipientId !== userId) throw new ForbiddenException();
    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { recipientId: userId, read: false },
      data: { read: true },
    });
    return { ok: true };
  }

  async remove(userId: string, id: string) {
    const n = await this.prisma.notification.findUnique({ where: { id } });
    if (!n) throw new NotFoundException('Notification not found');
    if (n.recipientId !== userId) throw new ForbiddenException();
    await this.prisma.notification.delete({ where: { id } });
    return { deleted: true };
  }
}
