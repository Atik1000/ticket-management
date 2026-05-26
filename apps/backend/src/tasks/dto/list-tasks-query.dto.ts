import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export type TaskSortField = 'position' | 'priority' | 'dueDate' | 'createdAt' | 'updatedAt' | 'title';

const SORT_FIELDS: TaskSortField[] = ['position', 'priority', 'dueDate', 'createdAt', 'updatedAt', 'title'];

export class ListTasksQueryDto {
  @ApiPropertyOptional({ description: 'Free-text search over title + description' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({ enum: TaskStatus })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiPropertyOptional({ description: 'Filter by assignee id, or "me" for the current user, or "unassigned"' })
  @IsOptional()
  @IsString()
  assignee?: string;

  @ApiPropertyOptional({ description: 'Filter by a label (single tag string)' })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiPropertyOptional({ enum: SORT_FIELDS, default: 'position' })
  @IsOptional()
  @IsString()
  sort?: TaskSortField;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsString()
  order?: 'asc' | 'desc';
}
