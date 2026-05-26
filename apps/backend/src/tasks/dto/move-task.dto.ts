import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '@prisma/client';
import { IsEnum, IsInt, Min } from 'class-validator';

export class MoveTaskDto {
  @ApiProperty({ enum: TaskStatus })
  @IsEnum(TaskStatus)
  status!: TaskStatus;

  @ApiProperty({ example: 0, description: 'Zero-based position within the destination column' })
  @IsInt()
  @Min(0)
  position!: number;
}
