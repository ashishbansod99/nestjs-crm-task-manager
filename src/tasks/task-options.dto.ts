import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { TaskStatus } from './task.entity';

export class UpdateTaskDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 150)
  @Matches(/\S/)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 5000)
  @Matches(/\S/)
  description?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  dueDate?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  assignedTo?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  customerId?: number;
}

export class TaskFiltersDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(150)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;
}