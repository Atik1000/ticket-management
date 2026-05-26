import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BoardMemberGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const boardId: string | undefined = req.params?.id ?? req.params?.boardId ?? req.body?.boardId;
    const userId: string | undefined = req.user?.id;

    if (!boardId || !userId) throw new ForbiddenException('Board context missing');

    const member = await this.prisma.boardMember.findUnique({
      where: { boardId_userId: { boardId, userId } },
    });
    if (!member) throw new ForbiddenException('You are not a member of this board');

    req.boardMember = member;
    return true;
  }
}
