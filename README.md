# Ticket Board — Trello/Jira-style task management

Full-stack monorepo. **Backend** is NestJS + Prisma + PostgreSQL with JWT auth and a complete boards/tasks/comments API. **Frontend** is a minimal Next.js 15 (App Router) shell that authenticates against the backend — UI for the full Kanban board comes in a follow-up phase.

## Stack

| Layer    | Tech                                                    |
| -------- | ------------------------------------------------------- |
| Frontend | Next.js 15, TypeScript, Tailwind, App Router            |
| Backend  | NestJS 10, Prisma 5, PostgreSQL, JWT (access + refresh) |
| Infra    | Docker Compose for local; Vercel + Render + Neon free   |

## Repo layout

```
ticket-board/
├── apps/
│   ├── backend/      # NestJS API
│   └── frontend/     # Next.js shell
├── docker-compose.yml
├── DEPLOYMENT.md
└── README.md
```

## Quick start (local, no Docker)

Requires Node 20+, npm 10+, and a Postgres instance (local or Neon).

```bash
# 1. Install everything
cd ticket-board
npm install

# 2. Configure backend
cp apps/backend/.env.example apps/backend/.env
#   edit DATABASE_URL + JWT secrets

# 3. Create schema and seed
npm run db:migrate
npm run db:seed

# 4. Configure frontend
cp apps/frontend/.env.example apps/frontend/.env.local

# 5. Run both apps
npm run dev
```

- Backend → http://localhost:4000
- Frontend → http://localhost:3000
- Swagger → http://localhost:4000/docs

## Quick start (Docker)

```bash
docker-compose up --build
```

This starts Postgres + backend + frontend. The backend container runs migrations on boot.

## Seed accounts

After `npm run db:seed`:

| Email                | Password    | Role   |
| -------------------- | ----------- | ------ |
| admin@ticketboard.io | Admin123!   | ADMIN  |
| alice@ticketboard.io | Password1!  | MEMBER |
| bob@ticketboard.io   | Password1!  | MEMBER |

## API overview

All endpoints prefixed with `/api`. Full schema in Swagger at `/docs`.

| Method | Path                              | Purpose                          |
| ------ | --------------------------------- | -------------------------------- |
| POST   | /auth/register                    | Sign up with email + password    |
| POST   | /auth/login                       | Get access + refresh tokens      |
| POST   | /auth/refresh                     | Rotate access token              |
| POST   | /auth/logout                      | Invalidate refresh token         |
| POST   | /auth/forgot-password             | Send password-reset link         |
| POST   | /auth/reset-password              | Set a new password via token     |
| POST   | /auth/verify-email                | Mark account verified via token  |
| POST   | /auth/request-verification        | Re-send verification email       |
| GET    | /users/me                         | Current user + profile           |
| PATCH  | /users/me                         | Update profile / set username    |
| GET    | /users/search?q=...               | Find users by username/email     |
| GET    | /boards                           | List boards I'm a member of      |
| POST   | /boards                           | Create a board                   |
| GET    | /boards/:id                       | Board detail w/ tasks + members  |
| PATCH  | /boards/:id                       | Update board                     |
| DELETE | /boards/:id                       | Delete board (owner only)        |
| POST   | /boards/:id/members               | Add member by username/email     |
| DELETE | /boards/:id/members/:userId       | Remove member                    |
| GET    | /boards/:id/tasks                 | List tasks (supports q/status/priority/assignee/label/sort/order) |
| POST   | /boards/:id/tasks                 | Create task                      |
| PATCH  | /tasks/:id                        | Update task                      |
| PATCH  | /tasks/:id/move                   | Change status / reorder          |
| DELETE | /tasks/:id                        | Delete task                      |
| GET    | /tasks/:id/comments               | List comments (with reactions)   |
| POST   | /tasks/:id/comments               | Add comment (supports @mentions) |
| DELETE | /comments/:id                     | Delete comment                   |
| POST   | /comments/:id/reactions           | Toggle an emoji reaction         |
| GET    | /notifications                    | List notifications (paginated)   |
| GET    | /notifications/unread-count       | Unread count                     |
| PATCH  | /notifications/:id/read           | Mark one as read                 |
| PATCH  | /notifications/read-all           | Mark all as read                 |
| DELETE | /notifications/:id                | Delete a notification            |
| GET    | /boards/:id/activity              | Board activity log               |
| GET    | /tasks/:id/activity               | Task activity timeline           |
| GET    | /tasks/:id/attachments            | List attachments for a task      |
| POST   | /tasks/:id/attachments            | Upload attachment (multipart)    |
| DELETE | /attachments/:id                  | Delete attachment                |
| GET    | /stats/me                         | Personal dashboard stats         |
| GET    | /stats/boards/:id                 | Board stats                      |
| GET    | /admin/stats                      | Global counts (ADMIN)            |
| GET    | /admin/users                      | Paginated user list (ADMIN)      |
| GET    | /admin/boards                     | Paginated board list (ADMIN)     |
| PATCH  | /admin/users/:id/role             | Change a user's role (ADMIN)     |
| DELETE | /admin/users/:id                  | Delete a user (ADMIN)            |
| GET    | /uploads/:filename                | Static file served from disk     |
| GET    | /ai/status                        | Is the AI summary feature enabled? |
| POST   | /ai/boards/:id/summary            | LLM-generated board summary (5-min cache) |

### Realtime (WebSocket)

The backend exposes a Socket.IO namespace at **`/ws`**. Clients authenticate with their JWT in the handshake `auth.token` field, then `emit('board:join', { boardId })` to subscribe to a board's room.

**Server → client events**

| Event                  | Payload                                                          | Room      |
| ---------------------- | ---------------------------------------------------------------- | --------- |
| `task:created`         | full `Task`                                                      | board     |
| `task:updated`         | full `Task`                                                      | board     |
| `task:moved`           | `{ id, status, position, from }`                                 | board     |
| `task:deleted`         | `{ id, boardId }`                                                | board     |
| `comment:created`      | full `Comment` (with reactions)                                  | board     |
| `comment:deleted`      | `{ id, taskId }`                                                 | board     |
| `reaction:added`       | `{ commentId, taskId, userId, emoji, comment }`                  | board     |
| `reaction:removed`     | `{ commentId, taskId, userId, emoji, comment }`                  | board     |
| `member:added`         | full `BoardMember`                                               | board     |
| `member:removed`       | `{ userId, boardId }`                                            | board     |
| `board:updated`        | `Board`                                                          | board     |
| `notification:created` | full `Notification`                                              | per-user  |
| `attachment:created`   | full `Attachment`                                                | board     |
| `attachment:deleted`   | `{ id, taskId }`                                                 | board     |
| `presence:update`      | `{ boardId, online: string[] }`                                  | board     |

## Scripts

```bash
npm run dev               # backend + frontend together
npm run dev:backend       # just backend
npm run dev:frontend      # just frontend
npm run build             # build both
npm run db:migrate        # prisma migrate dev
npm run db:seed           # seed sample data
npm run db:studio         # open Prisma Studio
```

## Deployment

See `DEPLOYMENT.md` for step-by-step instructions to deploy on **Vercel** (frontend) + **Render** or **Railway** (backend) + **Neon** (Postgres) — all on free tiers.

## Roadmap

✅ **Phase 1 — Foundation**: monorepo, Prisma schema, full NestJS backend with auth/boards/tasks/comments, minimal Next.js shell, Docker, deployment docs.

✅ **Phase 2 — Full Kanban UI**: drag-and-drop board (@dnd-kit), task create/edit modal with assignee picker and inline comments, board members panel with role management, polished dashboard with board cards, dark mode toggle, react-query for data + optimistic updates, framer-motion for transitions, polished landing + auth pages.

✅ **Phase 3 — Realtime + notifications + activity**: Socket.IO gateway with JWT-auth handshake, board rooms + per-user rooms, live task moves / creates / updates / deletes pushed to all viewers, live comment threads, notification bell with unread badge in the navbar, real-time push of notifications, REST endpoints for notification + activity inbox, activity timeline tab in the task modal.

✅ **Phase 4 — Attachments + analytics + admin + email**: file attachments with drag-and-drop upload (Multer + disk adapter, served via `/uploads`), realtime sync of attachment events, dashboard analytics (stat cards, completion trend area chart, status donut, due-this-week list) via Recharts, /stats endpoints for personal + board metrics, /admin page with system counts + paginated user/board tables + role management, pluggable email service (console transport in dev, SMTP via env in prod) that sends task-assignment notifications.

✅ **Phase 5 — PWA + shortcuts + calendar + AI**: installable PWA (manifest, service worker with shell cache + offline page, install prompt), global keyboard shortcuts with help modal (`?`, `c`, `t`, `g d`/`g a`/`g s`), calendar view as a toggle next to the Kanban (month grid, tasks placed by due-date, click-to-create), LLM-generated board summaries via Anthropic SDK with prompt caching (`POST /ai/boards/:id/summary`, 5-min server cache, no-op when `ANTHROPIC_API_KEY` is unset).

✅ **Phase 6 — Polish**: forgot-password + email verification flow (stateless signed tokens, links delivered via the pluggable email service), board task search/filter/sort, full SaaS landing page (hero, kanban preview, features grid, testimonials, pricing, CTA), frontend Docker healthcheck, typed realtime events for attachments, Anthropic SDK bumped to the latest stable release.

✅ **Phase 7 — Collaboration polish**: markdown comments (bold, italic, inline code, links, lists, code fences, blockquotes — rendered through React, no raw HTML), `@username` autocomplete with mention notifications (only fires for board members), emoji reactions on comments (toggle endpoint + 8-emoji quick picker + realtime sync), live online/offline presence (gateway tracks per-board socket count, green dot + "N online" badge on the members panel).

## License

MIT
