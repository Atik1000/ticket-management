import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ReactDto } from './dto/react.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('comments')
@Controller()
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get('tasks/:taskId/comments')
  @ApiOperation({ summary: 'List comments on a task' })
  list(@CurrentUser() user: { id: string }, @Param('taskId') taskId: string) {
    return this.comments.list(user.id, taskId);
  }

  @Post('tasks/:taskId/comments')
  @ApiOperation({ summary: 'Add a comment to a task (supports @mentions in the body)' })
  create(
    @CurrentUser() user: { id: string },
    @Param('taskId') taskId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.comments.create(user.id, taskId, dto);
  }

  @Delete('comments/:id')
  @ApiOperation({ summary: 'Delete a comment (author or admin)' })
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.comments.remove(user.id, id);
  }

  @Post('comments/:id/reactions')
  @ApiOperation({ summary: 'Toggle an emoji reaction on a comment' })
  react(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: ReactDto,
  ) {
    return this.comments.toggleReaction(user.id, id, dto.emoji);
  }
}
