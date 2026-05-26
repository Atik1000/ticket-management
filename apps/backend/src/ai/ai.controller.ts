import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(private readonly svc: AiService) {}

  @Get('status')
  @ApiOperation({ summary: 'Is the AI summary feature configured?' })
  status() {
    return { configured: this.svc.isConfigured() };
  }

  @Post('boards/:boardId/summary')
  @ApiOperation({ summary: 'Generate an LLM summary of a board (member only, 5-min cache)' })
  summary(
    @CurrentUser() user: { id: string },
    @Param('boardId') boardId: string,
    @Query('force') force?: string,
  ) {
    return this.svc.summarizeBoard(user.id, boardId, force === 'true');
  }
}
