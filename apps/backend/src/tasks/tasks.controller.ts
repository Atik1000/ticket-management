import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('tasks')
@Controller()
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get('boards/:boardId/tasks')
  @ApiOperation({ summary: 'List tasks for a board (supports search/filter/sort)' })
  list(
    @CurrentUser() user: { id: string },
    @Param('boardId') boardId: string,
    @Query() query: ListTasksQueryDto,
  ) {
    return this.tasks.listForBoard(user.id, boardId, query);
  }

  @Post('boards/:boardId/tasks')
  @ApiOperation({ summary: 'Create task on board' })
  create(
    @CurrentUser() user: { id: string },
    @Param('boardId') boardId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasks.create(user.id, boardId, dto);
  }

  @Patch('tasks/:id')
  @ApiOperation({ summary: 'Update a task' })
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.update(user.id, id, dto);
  }

  @Patch('tasks/:id/move')
  @ApiOperation({ summary: 'Change task status and reorder position' })
  move(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasks.move(user.id, id, dto);
  }

  @Delete('tasks/:id')
  @ApiOperation({ summary: 'Delete a task' })
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.tasks.remove(user.id, id);
  }
}
