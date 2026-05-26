import { ApiPropertyOptional } from '@nestjs/swagger';
import { BoardRole } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';

export class AddMemberDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ enum: BoardRole, default: BoardRole.MEMBER })
  @IsOptional()
  @IsEnum(BoardRole)
  role?: BoardRole;
}
