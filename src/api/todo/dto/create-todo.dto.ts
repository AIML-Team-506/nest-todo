import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';

export class CreateTodoDto {
  @ApiProperty({ example: 'Buy groceries', description: 'Title of the todo item' })
  @IsString()
  @Length(1, 255)
  title: string;

  @ApiProperty({ example: 'Buy milk, bread, and eggs', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: false, description: 'Whether the todo is done or not', required: false })
  @IsOptional()
  @IsBoolean()
  done?: boolean;
}
