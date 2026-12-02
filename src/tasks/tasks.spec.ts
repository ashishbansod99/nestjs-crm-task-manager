import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { User, UserRole } from '../auth/user.entity';
import { Customer } from '../customers/customer.entity';
import type { CreateTaskDto } from './create-task.dto';
import { Task } from './task.entity';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

describe('Tasks unit tests', () => {
  const actor = {
    id: 1,
    name: 'Demo User',
    email: 'demo@example.com',
    role: UserRole.USER,
  };

  const dto: CreateTaskDto = {
    title: 'Follow-up call',
    description: 'Call the customer',
    dueDate: '2030-01-15',
  };

  const tasks = {} as Repository<Task>;
  const users = {} as Repository<User>;
  const customers = {} as Repository<Customer>;

  it('rejects assignment to another user by a regular user', async () => {
    const service = new TasksService(tasks, users, customers);

    await expect(
      service.create(actor, { ...dto, assignedTo: 2 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects customer filtering by a regular user', () => {
    const service = new TasksService(
      { createQueryBuilder: jest.fn().mockReturnValue({ andWhere: jest.fn() }) } as unknown as Repository<Task>,
      users,
      customers,
    );

    expect(() => service.findAll(actor, { customerId: 1 })).toThrow(
      ForbiddenException,
    );
  });

  it('passes the authenticated user and task data to the service', async () => {
    const service = new TasksService(tasks, users, customers);
    const task = Object.assign(new Task(), { id: 3, title: dto.title });
    const create = jest.spyOn(service, 'create').mockResolvedValue(task);
    const controller = new TasksController(service);

    await expect(controller.create({ headers: {}, user: actor }, dto))
      .resolves.toEqual(task);

    expect(create).toHaveBeenCalledWith(actor, dto);
  });

  it('rejects a controller request without an authenticated user', () => {
    const service = new TasksService(tasks, users, customers);
    const controller = new TasksController(service);

    expect(() => controller.findAll({ headers: {} }, {})).toThrow(
      UnauthorizedException,
    );
  });
});