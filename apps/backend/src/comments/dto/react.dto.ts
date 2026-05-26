import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ReactDto {
  @ApiProperty({ description: 'A single emoji (toggles on/off if already set by this user)', example: '👍' })
  @IsString()
  @MinLength(1)
  @MaxLength(32)
  emoji!: string;
}
