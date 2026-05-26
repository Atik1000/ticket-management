import {
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly svc: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List notifications for current user (newest first)' })
  list(
    @CurrentUser() user: { id: string },
    @Query('take') take?: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.svc.list(user.id, { take: take ? Number(take) : undefined, cursor });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Unread notification count' })
  unread(@CurrentUser() user: { id: string }) {
    return this.svc.unreadCount(user.id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  readAll(@CurrentUser() user: { id: string }) {
    return this.svc.markAllRead(user.id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  read(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.svc.markRead(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification' })
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.svc.remove(user.id, id);
  }
}
