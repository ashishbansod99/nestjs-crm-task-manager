import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PublicUser } from '../auth/auth.service';
import { User, UserRole } from '../auth/user.entity';
import { Customer } from '../customers/customer.entity';
import { CreateTaskDto } from './create-task.dto';
import { TaskFiltersDto, UpdateTaskDto } from './task-options.dto';
import { Task, TaskStatus } from './task.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasks: Repository<Task>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
  ) {}

  async create(actor: PublicUser, dto: CreateTaskDto): Promise<Task> {
    const assignedTo = dto.assignedTo ?? actor.id;
    await this.checkAssignment(actor, assignedTo);

    const task = this.tasks.create({
      title: dto.title.trim(),
      description: dto.description.trim(),
      dueDate: dto.dueDate,
      assignedTo,
      status: TaskStatus.TODO,
      customerId: null,
    });

    return this.tasks.save(task);
  }

  findAll(actor: PublicUser, filters: TaskFiltersDto): Promise<Task[]> {
    const query = this.tasks.createQueryBuilder('task');

    if (actor.role !== UserRole.ADMIN) {
      query.andWhere('task.assignedTo = :userId', { userId: actor.id });
    }

    if (filters.customerId !== undefined) {
      if (actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException('Only admins can filter by customer');
      }

      query.andWhere('task.customerId = :customerId', {
        customerId: filters.customerId,
      });
    }

    if (filters.status !== undefined) {
      query.andWhere('task.status = :status', { status: filters.status });
    }

    const title = filters.title?.trim().toLowerCase();

    if (title) {
      query.andWhere('LOCATE(:title, LOWER(task.title)) > 0', { title });
    }

    return query.orderBy('task.id', 'DESC').getMany();
  }

  async update(actor: PublicUser, id: number, dto: UpdateTaskDto): Promise<Task> {
    const criteria = this.taskCriteria(actor, id);
    const task = await this.tasks.findOneBy(criteria);

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const changes: Partial<Task> = {};

    if (dto.title !== undefined) changes.title = dto.title.trim();
    if (dto.description !== undefined) changes.description = dto.description.trim();
    if (dto.dueDate !== undefined) changes.dueDate = dto.dueDate;
    if (dto.status !== undefined) changes.status = dto.status;

    if (dto.assignedTo !== undefined) {
      await this.checkAssignment(actor, dto.assignedTo);
      changes.assignedTo = dto.assignedTo;
    }

    if (dto.customerId !== undefined) {
      if (actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException('Only admins can link tasks to customers');
      }

      if (!(await this.customers.existsBy({ id: dto.customerId }))) {
        throw new NotFoundException('Customer not found');
      }

      changes.customerId = dto.customerId;
    }

    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const result = await this.tasks.update(criteria, changes);

    if (!result.affected) {
      throw new NotFoundException('Task not found');
    }

    return this.tasks.merge(task, changes);
  }

  async remove(actor: PublicUser, id: number): Promise<void> {
    const result = await this.tasks.delete(this.taskCriteria(actor, id));

    if (!result.affected) {
      throw new NotFoundException('Task not found');
    }
  }

  private taskCriteria(actor: PublicUser, id: number) {
    return actor.role === UserRole.ADMIN
      ? { id }
      : { id, assignedTo: actor.id };
  }

  private async checkAssignment(
    actor: PublicUser,
    assignedTo: number,
  ): Promise<void> {
    if (actor.role !== UserRole.ADMIN && assignedTo !== actor.id) {
      throw new ForbiddenException('Only admins can assign tasks to other users');
    }

    if (!(await this.users.existsBy({ id: assignedTo }))) {
      throw new NotFoundException('Assigned user not found');
    }
  }
}