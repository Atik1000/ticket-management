import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, refreshTokenHash, ...safe } = user;
    return safe;
  }

  async updateMe(userId: string, dto: UpdateUserDto) {
    if (dto.username) {
      const taken = await this.prisma.user.findFirst({
        where: { username: dto.username, NOT: { id: userId } },
      });
      if (taken) throw new ConflictException('Username already taken');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.username !== undefined ? { username: dto.username } : {}),
        profile: {
          upsert: {
            create: {
              displayName: dto.displayName,
              avatarUrl: dto.avatarUrl,
              bio: dto.bio,
              timezone: dto.timezone,
            },
            update: {
              ...(dto.displayName !== undefined ? { displayName: dto.displayName } : {}),
              ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
              ...(dto.bio !== undefined ? { bio: dto.bio } : {}),
              ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
            },
          },
        },
      },
      include: { profile: true },
    });

    const { passwordHash, refreshTokenHash, ...safe } = user;
    return safe;
  }

  async search(query: string, limit = 10) {
    if (!query || query.trim().length < 2) return [];
    const q = query.trim();
    const users = await this.prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: limit,
      select: {
        id: true,
        email: true,
        username: true,
        profile: { select: { displayName: true, avatarUrl: true } },
      },
    });
    return users;
  }
}
