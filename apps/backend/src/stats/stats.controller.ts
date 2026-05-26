import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StatsService } from './stats.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('stats')
@Controller('stats')
export class StatsController {
  constructor(private readonly svc: StatsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Personal dashboard stats' })
  me(@CurrentUser() user: { id: string }) {
    return this.svc.forMe(user.id);
  }

  @Get('boards/:boardId')
  @ApiOperation({ summary: 'Board stats (member only)' })
  board(@CurrentUser() user: { id: string }, @Param('boardId') boardId: string) {
    return this.svc.forBoard(user.id, boardId);
  }
}
