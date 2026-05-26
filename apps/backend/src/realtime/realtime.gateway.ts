import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

interface AuthedSocket extends Socket {
  data: {
    userId?: string;
    email?: string;
    joinedBoards?: Set<string>;
  };
}

export type RealtimeEvent =
  | 'task:created'
  | 'task:updated'
  | 'task:moved'
  | 'task:deleted'
  | 'comment:created'
  | 'comment:updated'
  | 'comment:deleted'
  | 'reaction:added'
  | 'reaction:removed'
  | 'member:added'
  | 'member:removed'
  | 'board:updated'
  | 'attachment:created'
  | 'attachment:deleted'
  | 'presence:update';

@WebSocketGateway({
  namespace: '/ws',
  cors: {
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((s) => s.trim()),
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  /** boardId -> map of userId -> socket count (a user may have multiple tabs open) */
  private readonly presence = new Map<string, Map<string, number>>();

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: AuthedSocket) {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      (client.handshake.headers.authorization?.replace('Bearer ', '') as string | undefined) ??
      (client.handshake.query?.token as string | undefined);

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwt.verifyAsync(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      });
      client.data.userId = payload.sub;
      client.data.email = payload.email;
      client.data.joinedBoards = new Set();
      client.join(userRoom(payload.sub));
      this.logger.log(`WS connected: ${payload.email}`);
    } catch (err) {
      this.logger.warn(`WS auth failed: ${(err as Error).message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthedSocket) {
    const userId = client.data.userId;
    if (client.data.email) this.logger.log(`WS disconnected: ${client.data.email}`);
    if (!userId) return;
    for (const boardId of client.data.joinedBoards ?? []) {
      this.decrementPresence(boardId, userId);
    }
  }

  @SubscribeMessage('board:join')
  async joinBoard(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { boardId: string },
  ) {
    const userId = client.data.userId;
    if (!userId || !body?.boardId) return { ok: false };

    const member = await this.prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId: body.boardId, userId } },
    });
    if (!member) return { ok: false, error: 'forbidden' };

    client.join(boardRoom(body.boardId));
    client.data.joinedBoards?.add(body.boardId);
    this.incrementPresence(body.boardId, userId);
    return { ok: true, online: this.onlineUserIds(body.boardId) };
  }

  @SubscribeMessage('board:leave')
  leaveBoard(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() body: { boardId: string },
  ) {
    const userId = client.data.userId;
    if (!userId || !body?.boardId) return { ok: false };
    client.leave(boardRoom(body.boardId));
    client.data.joinedBoards?.delete(body.boardId);
    this.decrementPresence(body.boardId, userId);
    return { ok: true };
  }

  @SubscribeMessage('presence:list')
  presenceList(@MessageBody() body: { boardId: string }) {
    if (!body?.boardId) return { ok: false, online: [] as string[] };
    return { ok: true, online: this.onlineUserIds(body.boardId) };
  }

  /** Emit to everyone watching a board */
  emitToBoard(boardId: string, event: RealtimeEvent, payload: unknown) {
    this.server.to(boardRoom(boardId)).emit(event, payload);
  }

  /** Emit to a specific user across their tabs */
  emitToUser(userId: string, event: string, payload: unknown) {
    this.server.to(userRoom(userId)).emit(event, payload);
  }

  private incrementPresence(boardId: string, userId: string) {
    let board = this.presence.get(boardId);
    if (!board) {
      board = new Map();
      this.presence.set(boardId, board);
    }
    const current = board.get(userId) ?? 0;
    board.set(userId, current + 1);
    if (current === 0) this.broadcastPresence(boardId);
  }

  private decrementPresence(boardId: string, userId: string) {
    const board = this.presence.get(boardId);
    if (!board) return;
    const current = board.get(userId) ?? 0;
    if (current <= 1) {
      board.delete(userId);
      if (board.size === 0) this.presence.delete(boardId);
      this.broadcastPresence(boardId);
    } else {
      board.set(userId, current - 1);
    }
  }

  private broadcastPresence(boardId: string) {
    this.emitToBoard(boardId, 'presence:update', {
      boardId,
      online: this.onlineUserIds(boardId),
    });
  }

  private onlineUserIds(boardId: string): string[] {
    return Array.from(this.presence.get(boardId)?.keys() ?? []);
  }
}

const boardRoom = (id: string) => `board:${id}`;
const userRoom = (id: string) => `user:${id}`;
