import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { unlink } from 'fs/promises';
import { resolve, join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { BoardsService } from '../boards/boards.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly boards: BoardsService,
    private readonly gateway: RealtimeGateway,
    private readonly config: ConfigService,
  ) {}

  async list(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);
    return this.prisma.attachment.findMany({
      where: { taskId },
      orderBy: { createdAt: 'desc' },
      include: {
        uploader: { select: { id: true, username: true, profile: true } },
      },
    });
  }

  async upload(userId: string, taskId: string, file: Express.Multer.File) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');
    await this.boards.assertMembership(task.boardId, userId);

    const publicBase = this.config.get<string>('PUBLIC_UPLOAD_BASE') ?? '/uploads';
    const url = `${publicBase}/${file.filename}`;

    const attachment = await this.prisma.attachment.create({
      data: {
        taskId,
        uploaderId: userId,
        filename: file.originalname,
        url,
        mimeType: file.mimetype,
        size: file.size,
      },
      include: {
        uploader: { select: { id: true, username: true, profile: true } },
      },
    });

    this.gateway.emitToBoard(task.boardId, 'attachment:created', attachment);
    return attachment;
  }

  async remove(userId: string, attachmentId: string) {
    const a = await this.prisma.attachment.findUnique({
      where: { id: attachmentId },
      include: { task: true },
    });
    if (!a) throw new NotFoundException('Attachment not found');

    if (a.uploaderId !== userId) {
      const member = await this.boards.assertMembership(a.task.boardId, userId);
      if (member.role === 'MEMBER') {
        throw new ForbiddenException('Only the uploader or board admin can delete');
      }
    }

    const dir = resolve(this.config.get<string>('UPLOAD_DIR') ?? './uploads');
    const filename = a.url.split('/').pop();
    if (filename) {
      try {
        await unlink(join(dir, filename));
      } catch {
        /* file may already be gone */
      }
    }

    await this.prisma.attachment.delete({ where: { id: attachmentId } });
    this.gateway.emitToBoard(a.task.boardId, 'attachment:deleted', {
      id: attachmentId,
      taskId: a.taskId,
    });
    return { deleted: true };
  }
}
