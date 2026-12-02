import {
  IsDateString,
  IsInt,
  IsString,
  Length,
  Matches,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @Length(1, 150)
  @Matches(/\S/)
  title!: string;

  @IsString()
  @Length(1, 5000)
  @Matches(/\S/)
  description!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  dueDate!: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  assignedTo?: number;
}