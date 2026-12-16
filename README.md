# TaskFlow – MERN Task Manager

TaskFlow is a small full-stack task manager built with **MongoDB, Express.js, React and Node.js**.

**Problem it solves:** students and developers juggling many small to-dos (assignments, bug fixes, interview prep) need one place to capture tasks, prioritise them, track progress and spot what is overdue, without the overhead of a heavy project-management tool.

![TaskFlow screenshot](docs/screenshot.jpg)

## Features

- **Create, view, edit and delete tasks** (full CRUD backed by MongoDB)
- Each task has a **title, description, priority (low/medium/high), status (to do / in progress / done) and optional due date**
- **One-click status toggle**: click a task's status pill to move it to the next stage (to do → in progress → done)
- **Search** by title or description (case-insensitive, debounced)
- **Filter** by status and priority; **sort** by newest, oldest or due date
- **Dashboard counters** for total, to do, in progress and done tasks
- **Overdue highlighting** for unfinished tasks past their due date
- **Validation on both sides**: instant client-side feedback plus authoritative server-side validation with per-field error messages
- **Error handling**: clear messages for invalid input, invalid IDs, missing tasks, malformed JSON and an unreachable server

### User workflow

1. Add a task with the "New task" form (title is required).
2. Track progress by clicking the status pill or editing the task.
3. Use search/filters to focus on what matters (e.g. high priority + to do).
4. Delete tasks you no longer need (with a confirmation prompt).

## Tech stack

| Layer    | Technology                                        |
| -------- | ------------------------------------------------- |
| Frontend | React 19, Vite, plain CSS                         |
| Backend  | Node.js, Express 5                                |
| Database | MongoDB with Mongoose 9                           |
| Testing  | Node.js built-in test runner, Supertest, mongodb-memory-server |
| Linting  | oxlint (client)                                   |

## Architecture

```
mern-task-manager/
├── client/                    # React frontend (Vite)
│   └── src/
│       ├── api/tasks.js       # All HTTP calls; normalises errors from the API
│       ├── components/        # TaskForm, TaskList, TaskItem, Filters, StatsBar
│       ├── App.jsx            # Page state: tasks, filters, editing task, errors
│       └── index.css
└── server/                    # Express REST API
    ├── src/
    │   ├── config/db.js       # MongoDB connection
    │   ├── models/Task.js     # Mongoose schema + validation rules
    │   ├── controllers/       # Request handling / business logic
    │   ├── routes/            # URL → controller mapping
    │   ├── middleware/        # ObjectId validation, 404 + central error handler
    │   ├── app.js             # Express app (exported for tests)
    │   └── server.js          # Entry point: connect DB, start listening
    └── tests/tasks.test.js    # API integration tests
```

**Request flow:** React component → `api/tasks.js` (fetch) → Vite dev proxy `/api` → Express route → middleware → controller → Mongoose model → MongoDB. Errors thrown anywhere in a controller are passed to `next(err)` and turned into consistent JSON responses by `middleware/errorHandler.js`.

`app.js` and `server.js` are split on purpose so tests can import the app without opening a port or connecting to the real database.

### REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint       | Description                                                       |
| ------ | -------------- | ----------------------------------------------------------------- |
| GET    | `/health`      | Health check                                                      |
| GET    | `/tasks`       | List tasks. Query: `status`, `priority`, `search`, `sort` (`newest`/`oldest`/`dueDate`) |
| GET    | `/tasks/stats` | Count of tasks per status                                         |
| GET    | `/tasks/:id`   | Get one task                                                      |
| POST   | `/tasks`       | Create a task                                                     |
| PUT    | `/tasks/:id`   | Update a task (partial updates allowed)                           |
| DELETE | `/tasks/:id`   | Delete a task                                                     |

Example:

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Prepare demo","priority":"high","dueDate":"2026-12-20"}'
```

Error responses:

| Status | When                                                                 | Body example |
| ------ | -------------------------------------------------------------------- | ------------ |
| 400    | Validation failure, invalid id, invalid filter, malformed JSON       | `{"message":"Validation failed","errors":{"title":"Title is required"}}` |
| 404    | Task or route not found                                              | `{"message":"Task not found"}` |
| 500    | Unexpected server error (details logged on the server, not leaked)   | `{"message":"Internal server error"}` |

### Validation rules

- `title`: required, trimmed, 3–100 characters
- `description`: optional, up to 500 characters
- `status`: one of `todo`, `in-progress`, `done` (default `todo`)
- `priority`: one of `low`, `medium`, `high` (default `medium`)
- `dueDate`: optional, must be a valid date
- Only these fields are accepted from clients; anything else (e.g. `_id`, `createdAt`) is ignored.

## Setup and installation

### Prerequisites

- Node.js 20 or newer
- MongoDB running locally (default `mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Clone

```bash
git clone https://github.com/Latha6542/mern-task-manager.git
cd mern-task-manager
```

### 2. Backend

```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` if needed:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Frontend

```bash
cd ../client
npm install
```

## Running the application

Open two terminals:

```bash
# Terminal 1 – API
cd server
npm run dev        # or: npm start
```

```bash
# Terminal 2 – React app
cd client
npm run dev
```

Then open **http://localhost:5173**. The Vite dev server proxies `/api` requests to the Express server on port 5000.

## Testing

```bash
cd server
npm test
```

The suite contains **22 integration tests** that run the real Express app against an in-memory MongoDB instance (no local database needed; the MongoDB binary is downloaded on first run). They cover:

- creating tasks and confirming they are stored in the database
- validation errors (missing/short title, bad enum values, bad dates, malformed JSON)
- ignoring fields the client may not set
- listing, filtering, case-insensitive search, and safe handling of regex characters in search
- stats aggregation
- get / update / delete by id, including 400 for malformed ids and 404 for missing tasks
- validators running on updates, and rejecting empty updates
- 404 JSON for unknown routes

> If you already have MongoDB installed, you can skip the download by pointing the tests at your binary, e.g.
> `MONGOMS_SYSTEM_BINARY="C:/Program Files/MongoDB/Server/8.2/bin/mongod.exe" npm test`

The frontend was tested manually through the main workflows: creating a task, client-side validation messages, editing (form pre-fills and saves), deleting, toggling status, filtering, searching and the overdue highlight.

### Bugs found and fixed during development

- **Jest could not connect to MongoDB** (`Missing required sub-document 'driver' in the client metadata document`). The same connection worked in plain Node, so the problem was Jest's module sandbox with the current MongoDB driver. Switched the tests to Node's built-in `node:test` runner, which removed the issue and a dependency.
- **Search with regex characters**: searching for `.*` matched every task because the input was used as a raw regular expression. The input is now escaped, and a test covers it.
- **Edit form reset**: the form originally copied the selected task into state inside a `useEffect`, which the linter flagged as causing an extra render. The form now remounts with a `key` tied to the edited task, so its state is initialised once from props.

## Known limitations

- No authentication: all tasks are shared by everyone using the same database.
- No pagination: the list loads all matching tasks, which is fine for personal use but not for thousands of tasks.
- Dates are stored as UTC midnight; the overdue check compares calendar dates and can be off by a day near midnight in some time zones.
- Delete confirmation uses the browser's native `confirm` dialog.
- No automated frontend tests yet; the UI was tested manually.

## AI development experience (Code0)

<!--
  TODO (Latha): fill this section in with your own real experience using the
  Code0 VS Code extension (https://marketplace.visualstudio.com/items?itemName=frigga.code0).
  For each activity, describe: what you asked Code0, how it helped, what you
  checked yourself, and the final outcome. Delete this comment when done.
-->

| # | Development activity | How Code0 helped | What I verified independently | Outcome |
| - | -------------------- | ---------------- | ----------------------------- | ------- |
| 1 | _e.g. Understanding the project structure_ | | | |
| 2 | _e.g. Generating the Mongoose schema / API routes_ | | | |
| 3 | _e.g. Debugging the Jest/MongoDB connection error_ | | | |
| 4 | _e.g. Writing integration tests_ | | | |
| 5 | _e.g. Refactoring the edit form_ | | | |

## License

MIT
