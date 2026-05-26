import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({ description: 'The verification token sent to the user email' })
  @IsString()
  token!: string;
}
