# CRM Task Manager

A NestJS REST API for managing users, tasks, and customers. It uses MySQL and TypeORM for persistence, bcrypt for password hashing, and JWT for authentication.

## Features

- Register, sign in, and access protected routes with a JWT.
- Create, assign, update, and delete tasks. Filter by title and status.
- Regular users can manage their assigned tasks. Admins can access all tasks and manage users.
- Link multiple tasks to one customer. Admins can filter tasks by customer.

## Docker setup

1. Install and start Docker Desktop.
2. Create a local `.env.docker` file beside `compose.yaml`. Replace each placeholder with a different random value.

   ```dotenv
   CRM_DOCKER_DB_PASSWORD=replace_with_random_password
   CRM_DOCKER_ROOT_PASSWORD=replace_with_another_random_password
   CRM_DOCKER_JWT_SECRET=replace_with_a_long_random_secret
   ```

3. Run these commands from the project folder.

   ```powershell
   docker compose --env-file .env.docker up --build -d
   docker compose --env-file .env.docker ps
   ```

4. Once MySQL is healthy and the API container is running, open `http://localhost:3002/`.

## API endpoints

Send `Authorization: Bearer <accessToken>` for protected requests. Obtain the token from `POST /auth/login`.

| Method and path | Purpose |
| --- | --- |
| `POST /auth/register` | Register with `name`, `email`, and `password` |
| `POST /auth/login` | Sign in with `email` and `password` |
| `GET /auth/me` | View the signed-in user's profile |
| `GET /auth/admin-check` | Verify admin access |
| `POST /tasks` | Create a task with `title`, `description`, and `dueDate` (`YYYY-MM-DD`). Admins can set `assignedTo` |
| `GET /tasks?status=done&title=follow-up` | List accessible tasks and apply filters |
| `GET /tasks?customerId=1` | Filter tasks by customer as an admin |
| `PATCH /tasks/:id` | Update a task. Admins can link it using `customerId` |
| `DELETE /tasks/:id` | Delete an accessible task |
| `GET /customers`, `POST /customers` | List or create customers as an admin |
| `GET /admin/users` | List users as an admin |
| `PATCH /admin/users/:id`, `DELETE /admin/users/:id` | Rename a user or delete an unassigned regular user as an admin |

## Tests

Run unit tests from the project folder:

```powershell
npm test -- --runInBand
```

For E2E tests, configure the local MySQL connection and JWT secret in `.env`, and create a separate MySQL database named `nestjs_crm_task_manager_test`. Then run:

```powershell
$previousDb = $env:DB_DATABASE
$previousSync = $env:DB_SYNCHRONIZE
try {
    $env:DB_DATABASE = 'nestjs_crm_task_manager_test'
    $env:DB_SYNCHRONIZE = 'true'
    npm run test:e2e -- --runInBand
} finally {
    $env:DB_DATABASE = $previousDb
    $env:DB_SYNCHRONIZE = $previousSync
}
```

## Verification

- Local automated tests passed: 5 unit tests and 1 end-to-end test.
- The Docker image built successfully. Container startup is pending verification.

## Demo screenshots

1. [Login and JWT-protected profile](screenshots/01-login-jwt.png)
2. [Role-based access restriction](screenshots/02-role-access.png)
3. [Task updates, filters, and deletion](screenshots/03-task-crud-filters.png)
4. [Customer-task relationship and filtering](screenshots/04-customer-task.png)