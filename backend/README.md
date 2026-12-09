# Queue — Backend

Node.js + Express + MongoDB API for the Queue social media scheduler.

## Setup

```bash
npm install
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, etc.
npm run dev             # nodemon, http://localhost:5000
```

## Structure

```
server.js                        entry point
src/
  config/db.js                   MongoDB connection
  models/                        User, Account, Post (Mongoose schemas)
  middleware/auth.js             JWT auth guard (protect)
  controllers/                   route handlers
  routes/                        Express routers, mounted under /api/*
  services/socialProviders/      Twitter/Instagram/LinkedIn/Facebook publishing.
                                  Each file simulates success until you add
                                  real API keys in .env — the real API calls
                                  are written out and commented, ready to
                                  uncomment once you have OAuth credentials.
  services/scheduler.js          cron job, publishes due scheduled posts every minute
```

## API

| Method | Route                          | Description                        |
|--------|---------------------------------|-------------------------------------|
| POST   | /api/auth/register              | create account                     |
| POST   | /api/auth/login                 | log in, returns JWT                |
| GET    | /api/auth/me                    | current user (auth required)       |
| GET    | /api/posts?status=              | list posts (comma-separated filters: draft,scheduled,published,failed) |
| POST   | /api/posts                      | create post (schedule or publish now) |
| PUT    | /api/posts/:id                  | edit a draft/scheduled post        |
| DELETE | /api/posts/:id                  | delete a post                      |
| POST   | /api/posts/:id/publish-now      | publish immediately or retry failed platforms (returns 422 on full failure) |
| GET    | /api/accounts                   | list connected social accounts     |
| POST   | /api/accounts/connect           | connect an account                 |
| DELETE | /api/accounts/:id                | disconnect an account              |
| GET    | /api/analytics/overview         | aggregate stats for the dashboard  |
| POST   | /api/ai/generate-post           | AI caption generator (LLM or template fallback) |

All routes except `/api/auth/register` and `/api/auth/login` require
`Authorization: Bearer <token>`.
