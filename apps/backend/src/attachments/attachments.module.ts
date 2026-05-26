import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { diskStorage } from 'multer';
import { extname, resolve } from 'path';
import { mkdirSync } from 'fs';
import { nanoid } from 'nanoid';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsService } from './attachments.service';
import { BoardsModule } from '../boards/boards.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    BoardsModule,
    RealtimeModule,
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => {
        const dir = resolve(cfg.get<string>('UPLOAD_DIR') ?? './uploads');
        mkdirSync(dir, { recursive: true });
        return {
          storage: diskStorage({
            destination: dir,
            filename: (_req, file, cb) => {
              const ext = extname(file.originalname);
              cb(null, `${nanoid(16)}${ext}`);
            },
          }),
          limits: {
            fileSize: Number(cfg.get('UPLOAD_MAX_BYTES', 10 * 1024 * 1024)),
          },
        };
      },
    }),
  ],
  controllers: [AttachmentsController],
  providers: [AttachmentsService],
})
export class AttachmentsModule {}
