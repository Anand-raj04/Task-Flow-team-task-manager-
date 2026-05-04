# TaskFlow – Team Task Manager

A full-stack web app with role-based access, project management, and task tracking.

## Project Structure

```
task-manager/
├── backend/
│   ├── config/
│   │   └── database.js       # SQLite + Sequelize setup
│   ├── middleware/
│   │   └── auth.js           # JWT authentication + role checks
│   ├── models/
│   │   ├── index.js          # Model relationships
│   │   ├── User.js           # User model (name, email, password, role)
│   │   ├── Project.js        # Project model
│   │   └── Task.js           # Task model (title, status, priority, due date)
│   ├── routes/
│   │   ├── auth.js           # POST /signup, POST /login, GET /me
│   │   ├── projects.js       # CRUD for projects
│   │   ├── tasks.js          # CRUD for tasks + dashboard stats
│   │   └── users.js          # User management (admin)
│   ├── server.js             # Express entry point
│   ├── .env.example          # Environment variable template
│   └── package.json
├── frontend/
│   └── public/
│       ├── index.html        # Single-page app HTML
│       ├── style.css         # All styles
│       └── app.js            # All frontend JavaScript
├── package.json              # Root package.json (for Railway)
├── .gitignore
└── README.md
```

## Tech Stack

| Layer      | Technology                   | Why?                              |
|------------|------------------------------|-----------------------------------|
| Backend    | Node.js + Express.js         | Simple, fast REST API             |
| Database   | SQLite + Sequelize ORM       | File-based DB, no setup needed    |
| Auth       | JWT (JSON Web Tokens)        | Stateless, scalable auth          |
| Passwords  | bcryptjs                     | Secure password hashing           |
| Frontend   | Vanilla HTML/CSS/JavaScript  | No build tools needed             |

## REST API Reference

### Auth
```
POST /api/auth/signup   Body: { name, email, password, role }
POST /api/auth/login    Body: { email, password }
GET  /api/auth/me       Header: Authorization: Bearer <token>
```

### Projects (require auth)
```
GET    /api/projects          List all projects
POST   /api/projects          Create project (admin only)
GET    /api/projects/:id      Get project + all tasks
PUT    /api/projects/:id      Update project (admin only)
DELETE /api/projects/:id      Delete project (admin only)
```

### Tasks (require auth)
```
GET    /api/tasks             List tasks (filterable by status/priority/assignee)
GET    /api/tasks/dashboard   Dashboard stats + my tasks
POST   /api/tasks             Create task
PUT    /api/tasks/:id         Update task (admin: all fields; member: status only)
DELETE /api/tasks/:id         Delete task (admin only)
```

### Users (require auth + admin)
```
GET /api/users                List all users
PUT /api/users/:id/role       Update user role
```

## Role-Based Access

| Action                    | Admin | Member |
|---------------------------|-------|--------|
| Create projects           | ✅    | ❌     |
| Delete projects/tasks     | ✅    | ❌     |
| Create tasks              | ✅    | ✅     |
| Assign tasks to anyone    | ✅    | ❌     |
| Assign to self            | ✅    | ✅     |
| Update any task field     | ✅    | ❌     |
| Update own task's status  | ✅    | ✅     |
| View team members         | ✅    | ❌     |
| Change user roles         | ✅    | ❌     |

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp backend/.env.example backend/.env

```

### 3. Start the server
```bash
npm start
```

### 4. Open the app
Visit http://localhost:3000

The database is created automatically on first run.

### Demo accounts (created manually via signup)
- Admin: sign up with role = admin
- Member: sign up with role = member

## Deployment on Railway

### Step 1: Create a GitHub repository
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/Anand-raj04/Task-Flow-team-task-manager-.git
git push -u origin main
```

### Step 2: Deploy on Railway
1. Go to https://railway.app and sign up
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Railway auto-detects it as a Node.js app

### Step 3: Set Environment Variables on Railway
In your Railway project settings → Variables, add:
```
JWT_SECRET=your-very-long-random-secret-key-here
NODE_ENV=production
```

### Step 4: Get your URL
Railway gives you a URL like: `https://your-app.railway.app`

**That's it!** Railway handles the rest.

### Important for Production
- SQLite stores data in a file — Railway's filesystem is ephemeral
- For production, switch to PostgreSQL (Railway has a free Postgres addon)
- Update `config/database.js` to use `process.env.DATABASE_URL` instead of SQLite

## Key Concepts Explained

### What is JWT?
JSON Web Token = a signed string containing user data.
When you log in, the server creates a token. You send it with every request.
The server validates it without checking the database each time.

### What is ORM?
Object Relational Mapper = maps JavaScript objects to database tables.
Instead of `SELECT * FROM users WHERE id = 1`, you write `User.findByPk(1)`.

### What is Middleware?
Functions that run before your route handler.
`authenticate` checks the JWT. `requireAdmin` checks the role.
They either call `next()` (proceed) or send an error response.

### What is CORS?
Cross-Origin Resource Sharing = allows your frontend (localhost:5500)
to talk to your backend (localhost:3000) even though they're on different ports.
