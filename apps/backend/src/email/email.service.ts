import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Pluggable email service. In production wire SMTP_* env vars and we'll use nodemailer.
 * Without SMTP_HOST we log to stdout — fine for dev, CI, and free-tier launches.
 */
@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private fromAddress = 'Ticket Board <no-reply@ticketboard.io>';

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const host = this.config.get<string>('SMTP_HOST');
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get('SMTP_PORT', 587)),
        secure: this.config.get('SMTP_SECURE', 'false') === 'true',
        auth:
          this.config.get('SMTP_USER') && this.config.get('SMTP_PASS')
            ? { user: this.config.get('SMTP_USER'), pass: this.config.get('SMTP_PASS') }
            : undefined,
      });
      const from = this.config.get<string>('SMTP_FROM');
      if (from) this.fromAddress = from;
      this.logger.log(`Email transport: smtp://${host}`);
    } else {
      this.logger.log('Email transport: console (no SMTP_HOST configured)');
    }
  }

  async send(payload: EmailPayload) {
    if (!this.transporter) {
      this.logger.log(`[email→${payload.to}] ${payload.subject}\n${payload.text}`);
      return { delivered: false, channel: 'console' as const };
    }
    await this.transporter.sendMail({
      from: this.fromAddress,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    return { delivered: true, channel: 'smtp' as const };
  }

  async notifyTaskAssigned(opts: { to: string; assigneeName: string; taskTitle: string; boardName: string; url?: string }) {
    return this.send({
      to: opts.to,
      subject: `[Ticket Board] Assigned: "${opts.taskTitle}"`,
      text: `Hi ${opts.assigneeName},\n\nYou've been assigned to "${opts.taskTitle}" on board "${opts.boardName}".${opts.url ? `\n\n${opts.url}` : ''}\n\n— Ticket Board`,
    });
  }
}
