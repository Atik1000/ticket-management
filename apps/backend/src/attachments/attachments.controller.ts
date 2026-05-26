import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttachmentsService } from './attachments.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('attachments')
@Controller()
export class AttachmentsController {
  constructor(private readonly svc: AttachmentsService) {}

  @Get('tasks/:taskId/attachments')
  @ApiOperation({ summary: 'List attachments for a task' })
  list(@CurrentUser() user: { id: string }, @Param('taskId') taskId: string) {
    return this.svc.list(user.id, taskId);
  }

  @Post('tasks/:taskId/attachments')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a file attachment to a task' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  upload(
    @CurrentUser() user: { id: string },
    @Param('taskId') taskId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.svc.upload(user.id, taskId, file);
  }

  @Delete('attachments/:id')
  @ApiOperation({ summary: 'Delete an attachment (uploader or board admin)' })
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.svc.remove(user.id, id);
  }
}
