import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActivityService } from './activity.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('activity')
@Controller()
export class ActivityController {
  constructor(private readonly svc: ActivityService) {}

  @Get('boards/:boardId/activity')
  @ApiOperation({ summary: 'Recent activity for a board' })
  board(
    @CurrentUser() user: { id: string },
    @Param('boardId') boardId: string,
    @Query('take') take?: string,
  ) {
    return this.svc.listForBoard(user.id, boardId, take ? Number(take) : undefined);
  }

  @Get('tasks/:taskId/activity')
  @ApiOperation({ summary: 'Activity timeline for a task' })
  task(
    @CurrentUser() user: { id: string },
    @Param('taskId') taskId: string,
    @Query('take') take?: string,
  ) {
    return this.svc.listForTask(user.id, taskId, take ? Number(take) : undefined);
  }
}
