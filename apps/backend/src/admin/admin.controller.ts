import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SystemRole } from '@prisma/client';
import { IsEnum } from 'class-validator';
import { AdminService } from './admin.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

class SetRoleDto {
  @IsEnum(SystemRole)
  role!: SystemRole;
}

@ApiBearerAuth()
@ApiTags('admin')
@Roles(SystemRole.ADMIN)
@UseGuards(RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly svc: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Global counts' })
  stats() {
    return this.svc.stats();
  }

  @Get('users')
  @ApiOperation({ summary: 'List users (paginated)' })
  users(
    @Query('take') take?: string,
    @Query('skip') skip?: string,
    @Query('q') q?: string,
  ) {
    return this.svc.listUsers({
      take: take ? Number(take) : undefined,
      skip: skip ? Number(skip) : undefined,
      q,
    });
  }

  @Get('boards')
  @ApiOperation({ summary: 'List boards (paginated)' })
  boards(@Query('take') take?: string, @Query('skip') skip?: string) {
    return this.svc.listBoards({
      take: take ? Number(take) : undefined,
      skip: skip ? Number(skip) : undefined,
    });
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: "Change a user's system role" })
  setRole(@Param('id') id: string, @Body() dto: SetRoleDto) {
    return this.svc.setRole(id, dto.role);
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Delete a user (cannot delete yourself)' })
  remove(@CurrentUser() admin: { id: string }, @Param('id') id: string) {
    return this.svc.deleteUser(admin.id, id);
  }
}
