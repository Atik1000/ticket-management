import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BoardsService } from './boards.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiBearerAuth()
@ApiTags('boards')
@Controller('boards')
export class BoardsController {
  constructor(private readonly boards: BoardsService) {}

  @Get()
  @ApiOperation({ summary: 'List boards the current user is a member of' })
  list(@CurrentUser() user: { id: string }) {
    return this.boards.listForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new board' })
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateBoardDto) {
    return this.boards.create(user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Board detail including tasks and members' })
  find(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.boards.findOne(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update board (owner/admin only)' })
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateBoardDto,
  ) {
    return this.boards.update(user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete board (owner only)' })
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.boards.remove(user.id, id);
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Add a member by username or email' })
  addMember(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.boards.addMember(user.id, id, dto);
  }

  @Delete(':id/members/:userId')
  @ApiOperation({ summary: 'Remove a member' })
  removeMember(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.boards.removeMember(user.id, id, userId);
  }
}
