import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SystemRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [users, boards, tasks, comments, attachments, notifications] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.board.count(),
      this.prisma.task.count(),
      this.prisma.comment.count(),
      this.prisma.attachment.count(),
      this.prisma.notification.count(),
    ]);
    return { users, boards, tasks, comments, attachments, notifications };
  }

  async listUsers({ take = 50, skip = 0, q }: { take?: number; skip?: number; q?: string }) {
    const where = q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' as const } },
            { username: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Math.min(take, 100),
        skip,
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          emailVerified: true,
          createdAt: true,
          profile: { select: { displayName: true, avatarUrl: true } },
          _count: { select: { boardMemberships: true, assignedTasks: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  async listBoards({ take = 50, skip = 0 }: { take?: number; skip?: number } = {}) {
    const [items, total] = await Promise.all([
      this.prisma.board.findMany({
        orderBy: { createdAt: 'desc' },
        take: Math.min(take, 100),
        skip,
        include: {
          owner: { select: { id: true, email: true, username: true } },
          _count: { select: { tasks: true, members: true } },
        },
      }),
      this.prisma.board.count(),
    ]);
    return { items, total };
  }

  async setRole(targetId: string, role: SystemRole) {
    if (!Object.values(SystemRole).includes(role)) {
      throw new BadRequestException('Invalid role');
    }
    return this.prisma.user.update({
      where: { id: targetId },
      data: { role },
      select: { id: true, email: true, username: true, role: true },
    });
  }

  async deleteUser(adminId: string, targetId: string) {
    if (adminId === targetId) throw new BadRequestException('Cannot delete yourself');
    const user = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.delete({ where: { id: targetId } });
    return { deleted: true };
  }
}
