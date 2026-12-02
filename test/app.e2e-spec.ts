import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource, In } from 'typeorm';
import { AppModule } from '../src/app.module';
import { User } from '../src/auth/user.entity';
import { Task } from '../src/tasks/task.entity';

describe('CRM API (e2e)', () => {
  let app: INestApplication | undefined;
  let server: Server;
  const userIds: number[] = [];

  beforeAll(async () => {
    if (process.env.DB_DATABASE !== 'nestjs_crm_task_manager_test') {
      throw new Error('Run E2E tests against nestjs_crm_task_manager_test');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    await app.init();
    server = app.getHttpServer() as Server;
  }, 30000);

  afterAll(async () => {
    if (!app) return;

    try {
      if (userIds.length) {
        const database = app.get(DataSource);
        await database.getRepository(Task).delete({ assignedTo: In(userIds) });
        await database.getRepository(User).delete({ id: In(userIds) });
      }
    } finally {
      await app.close();
    }
  });

  async function createTestUser() {
    const email = `e2e-${randomUUID()}@example.com`;
    const password = randomUUID();

    const registration = await request(server)
      .post('/auth/register')
      .send({ name: 'E2E User', email, password })
      .expect(201);

    const { id } = registration.body as { id: number };
    userIds.push(id);
    expect(registration.body).not.toHaveProperty('passwordHash');

    await request(server)
      .post('/auth/login')
      .send({ email, password: 'incorrect-password' })
      .expect(401);

    const login = await request(server)
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      id,
      token: (login.body as { accessToken: string }).accessToken,
    };
  }

  it('authenticates a user and limits task access to the assignee', async () => {
    const owner = await createTestUser();
    const other = await createTestUser();

    await request(server).get('/tasks').expect(401);
    await request(server)
      .get('/auth/me')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ id: owner.id, role: 'user' });
      });

    await request(server)
      .get('/admin/users')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(403);

    const created = await request(server)
      .post('/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'E2E follow-up',
        description: 'Check the task lifecycle',
        dueDate: '2030-01-15',
      })
      .expect(201);

    const { id: taskId } = created.body as { id: number };
    const taskUrl = `/tasks/${taskId}`;

    await request(server)
      .patch(taskUrl)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ status: 'done' })
      .expect(404);

    await request(server)
      .patch(taskUrl)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'done' })
      .expect(200);

    await request(server)
      .get('/tasks')
      .query({ status: 'done', title: 'follow-up' })
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual([
          expect.objectContaining({ id: taskId, status: 'done' }),
        ]);
      });

    await request(server)
      .get('/tasks')
      .set('Authorization', `Bearer ${other.token}`)
      .expect(200, []);

    await request(server)
      .delete(taskUrl)
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(204);
  }, 30000);
});