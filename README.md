# Team Task Manager (MERN)

Production-ready Team Task Manager web app with role-based access control.

## Folder Structure

```text
EtharaAi/
  backend/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      utils/
    seedAdmin.js
    .env.example
  frontend/
    src/
      api/
      components/
      context/
      pages/
    .env.example
  package.json
```

## Tech Stack

- Backend: Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt
- Frontend: React, Tailwind CSS, Axios, React Router
- Deployment: Railway-ready configuration via environment variables

## Setup (Local)

### 1) Install dependencies

```bash
npm install
npm run setup
```

### 2) Configure backend env

Copy `backend/.env.example` to `backend/.env` and set values:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/team-task-manager
JWT_SECRET=change_this_super_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@12345
```

### 3) Configure frontend env

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4) Seed Admin user (required)

> Admin cannot be created by signup; this script creates Admin directly in DB.

```bash
cd backend
npm run seed:admin
```

### 5) Run app

From root:

```bash
npm run dev
```

- Backend: `http://localhost:5000`
- Frontend: `http://localhost:5173`

## Role Rules (Enforced)

- Signup always creates `role = Member`.
- No role field in signup UI.
- Admin only via DB seed/manual insert.
- Middleware-based RBAC on protected APIs.

## Functional Highlights

- Authentication with secure JWT flow and bcrypt password hashing
- Admin-only project/task/user management with strict role guards
- Members can view assigned projects and update only their assigned tasks
- Kanban board supports drag-and-drop status updates with permission checks
- Dashboard includes total tasks, status groups, tasks per user, and overdue count

## UI/UX Improvements

- Responsive modern interface built with Tailwind CSS
- Improved auth forms with password show/hide and cleaner visual hierarchy
- Search on Projects, Tasks, and Users screens
- Confirmation prompts for destructive actions (delete project/task/user)
- Enhanced task cards with priority badges, due-date badges, and overdue highlighting
- Column drop highlight in Kanban during drag-and-drop interactions
- Better loading/disabled states and clearer API error feedback

## Full Project Flow

### 1) System Startup Flow

1. Install dependencies from root (`npm install`, `npm run setup`).
2. Configure environment variables in `backend/.env` and `frontend/.env`.
3. Seed admin directly in DB using `npm run seed:admin` from `backend`.
4. Start both services using `npm run dev` from root:
   - Backend starts Express server and connects to MongoDB.
   - Frontend starts Vite and points Axios to `VITE_API_URL`.

### 2) Authentication and Session Flow

1. User signs up with `name`, `email`, `password` from frontend signup page.
2. Backend validates input, hashes password with bcrypt, and creates user with role fixed to `Member`.
3. User logs in; backend verifies credentials and returns JWT token.
4. Frontend stores token in `localStorage`.
5. Axios interceptor attaches `Authorization: Bearer <token>` on protected API calls.
6. Backend `protect` middleware verifies token and injects `req.user`.

### 3) Role-Based Authorization Flow

1. After token verification, `authorize(\"Admin\")` middleware protects admin-only endpoints.
2. Admin-only operations include:
   - Create/delete projects
   - Add/remove project members
   - Create/delete tasks
   - Manage users (change role, delete user)
3. Member behavior:
   - Can only view assigned projects
   - Can only view assigned tasks
   - Can update only their own assigned task status

### 4) Project Management Flow

1. Admin creates a project from Projects page.
2. Backend stores project with:
   - `admin = current admin user`
   - `members` initialized with admin
3. Admin adds members to project:
   - Backend validates users exist and enforces member-role rules
   - User and project references are synchronized
4. Admin removes members:
   - Backend blocks removing project admin
   - Backend blocks removal if member still has assigned tasks in that project
5. On project delete:
   - Related tasks are deleted
   - Project references are removed from users

### 5) Task Management and Kanban Flow

1. Admin creates task with title, description, due date, priority, assignee, and project.
2. Backend validates:
   - Project exists
   - Assignee exists
   - Assignee belongs to the selected project
3. Task is linked to both `Task` collection and `Project.tasks`.
4. Task Board page fetches tasks and groups them into:
   - `Todo`, `In Progress`, `Done`
5. Status updates happen in two ways:
   - Click status buttons
   - Drag-and-drop card across Kanban columns
6. Backend enforces permissions on update:
   - Admin can update any task
   - Member can update only assigned tasks (status only)

### 6) Dashboard Analytics Flow

1. Dashboard calls `/api/dashboard/stats`.
2. Backend computes:
   - Total task count
   - Task count grouped by status
   - Task count per user
   - Overdue tasks (`dueDate < now` and `status != Done`)
3. Frontend renders KPI cards, status progress bars, and user workload list.

### 7) Users Management Flow (Admin)

1. Admin opens Users page and gets all users except self.
2. Admin can:
   - Change user role (`Member` <-> `Admin`)
   - Delete user (with backend safety checks)
3. Backend safety checks include:
   - Admin cannot delete self
   - Cannot delete a user who is admin of existing projects
   - Related task/project links are cleaned up where required

### 8) Error Handling and Validation Flow

1. Requests are validated with `express-validator`.
2. Validation errors return structured `400` responses.
3. Not found routes go through `notFound` middleware.
4. Centralized `errorHandler` sends consistent error responses.
5. Frontend catches API errors and shows user-friendly messages.

### 9) Deployment Flow (Railway)

1. Deploy backend service from `backend/` with env variables.
2. Seed admin once in Railway shell (`node seedAdmin.js`).
3. Deploy frontend service from `frontend/` with `VITE_API_URL` pointing to backend `/api`.
4. Update backend `CLIENT_URL` to deployed frontend URL for secure CORS.

## API Endpoints

### Auth

- `POST /api/auth/signup` - Member signup
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

### Users

- `GET /api/users` - List users (admin gets all users except self, member gets self)
- `PATCH /api/users/:userId/role` - Admin updates a user's role (`Member` or `Admin`)
- `DELETE /api/users/:userId` - Admin deletes a user (cannot delete self; cannot delete project-owner admin)

### Projects

- `GET /api/projects` - Admin: all projects, Member: assigned projects
- `POST /api/projects` - Admin create project
- `PATCH /api/projects/:projectId/members` - Admin set/add project members
- `DELETE /api/projects/:projectId/members/:memberId` - Admin remove member
- `DELETE /api/projects/:projectId` - Admin delete project

### Tasks

- `GET /api/tasks?status=&assignedTo=&project=` - Filtered tasks
- `POST /api/tasks` - Admin create and assign task
- `PATCH /api/tasks/:taskId` - Admin update any task; Member only assigned task status
- `DELETE /api/tasks/:taskId` - Admin delete task
- Supports Kanban drag-and-drop status changes from frontend

### Dashboard

- `GET /api/dashboard/stats` - totals, status grouping, tasks/user, overdue count

### Health

- `GET /api/health`

## Railway Deployment

### Backend (Railway service)

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Set env vars:
  - `NODE_ENV=production`
  - `PORT` (Railway provides it automatically)
  - `MONGO_URI`
  - `JWT_SECRET`
  - `JWT_EXPIRES_IN`
  - `CLIENT_URL` (frontend deployed URL)
  - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (for one-time seed)

After deploy, run one-time command in Railway shell:

```bash
node seedAdmin.js
```

### Frontend (Railway static/web service)

- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Start command: `npm run preview -- --host 0.0.0.0 --port $PORT`
- Env var:
  - `VITE_API_URL=https://<your-backend-domain>/api`

## Notes

- Use strong JWT and admin password secrets in production.
- For stricter production security, configure CORS with exact frontend domain in `CLIENT_URL`.
- Project membership and task assignment integrity checks are enforced on backend.
- Members cannot update tasks that are not assigned to them.
- Admin is hidden from its own Users list to prevent accidental self-management actions.
