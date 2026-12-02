import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { CreateTaskDto } from './create-task.dto';
import { TaskFiltersDto, UpdateTaskDto } from './task-options.dto';
import { TasksService } from './tasks.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(this.getActor(request), dto);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest, @Query() filters: TaskFiltersDto) {
    return this.tasksService.findAll(this.getActor(request), filters);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(this.getActor(request), id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Req() request: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.tasksService.remove(this.getActor(request), id);
  }

  private getActor(request: AuthenticatedRequest) {
    if (!request.user) {
      throw new UnauthorizedException();
    }

    return request.user;
  }
}