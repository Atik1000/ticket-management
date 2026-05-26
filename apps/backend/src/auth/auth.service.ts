import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

const PWRESET_TTL = '1h';
const VERIFY_TTL = '24h';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    if (dto.username) {
      const usernameTaken = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (usernameTaken) throw new ConflictException('Username already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        passwordHash,
        profile: { create: { displayName: dto.displayName ?? dto.email.split('@')[0] } },
      },
      include: { profile: true },
    });

    // Fire-and-forget verification email (logs to console without SMTP).
    this.sendVerificationEmail(user.id, user.email).catch((e) =>
      this.logger.warn(`Verification email failed: ${(e as Error).message}`),
    );

    return this.issueTokens(user.id, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, user.email, user.role);
  }

  async refresh(userId: string, presentedRefreshToken: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.refreshTokenHash) throw new ForbiddenException('Access denied');

    const ok = await bcrypt.compare(presentedRefreshToken, user.refreshTokenHash);
    if (!ok) throw new ForbiddenException('Access denied');

    return this.issueTokens(user.id, user.email, user.role);
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { loggedOut: true };
  }

  private async issueTokens(userId: string, email: string, role: string) {
    const payload: JwtPayload = { sub: userId, email, role };

    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_TTL', '15m'),
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get<string>('JWT_REFRESH_TTL', '7d'),
    });

    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: refreshHash },
    });

    return {
      accessToken,
      refreshToken,
      user: { id: userId, email, role },
    };
  }

  /**
   * Issue a short-lived signed token for a one-shot action like password reset
   * or email verification. Tokens are stateless: no DB row needed.
   */
  private async signActionToken(sub: string, kind: 'pwreset' | 'verify', ttl: string) {
    const secret =
      kind === 'pwreset'
        ? `${this.config.get<string>('JWT_ACCESS_SECRET')}::pwreset`
        : `${this.config.get<string>('JWT_ACCESS_SECRET')}::verify`;
    return this.jwt.signAsync({ sub, kind }, { secret, expiresIn: ttl });
  }

  private async verifyActionToken(token: string, kind: 'pwreset' | 'verify') {
    const secret =
      kind === 'pwreset'
        ? `${this.config.get<string>('JWT_ACCESS_SECRET')}::pwreset`
        : `${this.config.get<string>('JWT_ACCESS_SECRET')}::verify`;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; kind: string }>(token, { secret });
      if (payload.kind !== kind) throw new Error('Wrong token kind');
      return payload.sub;
    } catch {
      throw new BadRequestException('Invalid or expired token');
    }
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always return ok — don't leak which emails exist.
    if (!user) return { ok: true };

    const token = await this.signActionToken(user.id, 'pwreset', PWRESET_TTL);
    const base = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const url = `${base}/reset-password?token=${encodeURIComponent(token)}`;

    await this.email.send({
      to: user.email,
      subject: '[Ticket Board] Reset your password',
      text: `Click the link below to reset your password (valid for 1 hour):\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
    });

    return { ok: true };
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await this.verifyActionToken(token, 'pwreset');
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, refreshTokenHash: null },
    });
    return { ok: true };
  }

  async sendVerificationEmail(userId: string, email: string) {
    const token = await this.signActionToken(userId, 'verify', VERIFY_TTL);
    const base = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const url = `${base}/verify-email?token=${encodeURIComponent(token)}`;
    await this.email.send({
      to: email,
      subject: '[Ticket Board] Verify your email',
      text: `Welcome to Ticket Board! Click the link below to verify your email (valid for 24 hours):\n\n${url}`,
    });
    return { ok: true };
  }

  async requestVerification(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    if (user.emailVerified) return { ok: true, alreadyVerified: true };
    return this.sendVerificationEmail(user.id, user.email);
  }

  async verifyEmail(token: string) {
    const userId = await this.verifyActionToken(token, 'verify');
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerified: true },
    });
    return { ok: true };
  }
}
