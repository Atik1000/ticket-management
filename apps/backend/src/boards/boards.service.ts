import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ActivityType, BoardRole, NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { AddMemberDto } from './dto/add-member.dto';

@Injectable()
export class BoardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: RealtimeGateway,
  ) {}

  async listForUser(userId: string) {
    return this.prisma.board.findMany({
      where: { members: { some: { userId } } },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { tasks: true, members: true } },
        members: {
          include: { user: { select: { id: true, username: true, email: true, profile: true } } },
        },
      },
    });
  }

  async create(userId: string, dto: CreateBoardDto) {
    const board = await this.prisma.board.create({
      data: {
        name: dto.name,
        description: dto.description,
        color: dto.color,
        ownerId: userId,
        members: { create: { userId, role: BoardRole.OWNER } },
        activities: {
          create: { type: ActivityType.BOARD_CREATED, actorId: userId },
        },
      },
      include: { members: true },
    });
    return board;
  }

  async findOne(userId: string, boardId: string) {
    await this.assertMembership(boardId, userId);
    return this.prisma.board.findUnique({
      where: { id: boardId },
      include: {
        members: {
          include: { user: { select: { id: true, username: true, email: true, profile: true } } },
        },
        tasks: {
          orderBy: [{ status: 'asc' }, { position: 'asc' }],
          include: {
            assignee: { select: { id: true, username: true, profile: true } },
            reporter: { select: { id: true, username: true, profile: true } },
            _count: { select: { comments: true, attachments: true } },
          },
        },
      },
    });
  }

  async update(userId: string, boardId: string, dto: UpdateBoardDto) {
    await this.assertRole(boardId, userId, [BoardRole.OWNER, BoardRole.ADMIN]);
    const board = await this.prisma.board.update({
      where: { id: boardId },
      data: dto,
    });
    await this.prisma.activityLog.create({
      data: { boardId, actorId: userId, type: ActivityType.BOARD_UPDATED, metadata: dto as Prisma.JsonObject },
    });
    this.gateway.emitToBoard(boardId, 'board:updated', board);
    return board;
  }

  async remove(userId: string, boardId: string) {
    await this.assertRole(boardId, userId, [BoardRole.OWNER]);
    await this.prisma.board.delete({ where: { id: boardId } });
    return { deleted: true };
  }

  async addMember(userId: string, boardId: string, dto: AddMemberDto) {
    await this.assertRole(boardId, userId, [BoardRole.OWNER, BoardRole.ADMIN]);

    if (!dto.username && !dto.email) {
      throw new BadRequestException('Provide username or email');
    }

    const invitee = await this.prisma.user.findFirst({
      where: { OR: [{ username: dto.username }, { email: dto.email }].filter(Boolean) as any },
    });
    if (!invitee) throw new NotFoundException('User not found');

    const member = await this.prisma.boardMember.upsert({
      where: { boardId_userId: { boardId, userId: invitee.id } },
      update: { role: dto.role ?? BoardRole.MEMBER },
      create: { boardId, userId: invitee.id, role: dto.role ?? BoardRole.MEMBER },
      include: { user: { select: { id: true, username: true, email: true, profile: true } } },
    });

    await this.prisma.activityLog.create({
      data: {
        boardId,
        actorId: userId,
        type: ActivityType.MEMBER_ADDED,
        metadata: { memberId: invitee.id, role: member.role },
      },
    });
    this.gateway.emitToBoard(boardId, 'member:added', member);

    if (invitee.id !== userId) {
      const board = await this.prisma.board.findUnique({ where: { id: boardId }, select: { name: true } });
      await this.prisma.notification.create({
        data: {
          type: NotificationType.BOARD_INVITE,
          recipientId: invitee.id,
          actorId: userId,
          boardId,
          message: `You were added to "${board?.name ?? 'a board'}"`,
        },
      }).then((n) => this.gateway.emitToUser(invitee.id, 'notification:created', n));
    }

    return member;
  }

  async removeMember(userId: string, boardId: string, targetUserId: string) {
    await this.assertRole(boardId, userId, [BoardRole.OWNER, BoardRole.ADMIN]);

    const target = await this.prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId, userId: targetUserId } },
    });
    if (!target) throw new NotFoundException('Member not found');
    if (target.role === BoardRole.OWNER) throw new ForbiddenException('Cannot remove the board owner');

    await this.prisma.boardMember.delete({
      where: { boardId_userId: { boardId, userId: targetUserId } },
    });
    await this.prisma.activityLog.create({
      data: { boardId, actorId: userId, type: ActivityType.MEMBER_REMOVED, metadata: { memberId: targetUserId } },
    });
    this.gateway.emitToBoard(boardId, 'member:removed', { userId: targetUserId, boardId });
    return { removed: true };
  }

  async assertMembership(boardId: string, userId: string) {
    const m = await this.prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId, userId } },
    });
    if (!m) throw new ForbiddenException('You are not a member of this board');
    return m;
  }

  async assertRole(boardId: string, userId: string, roles: BoardRole[]) {
    const m = await this.assertMembership(boardId, userId);
    if (!roles.includes(m.role)) {
      throw new ForbiddenException(`Requires role: ${roles.join(' or ')}`);
    }
    return m;
  }
}
