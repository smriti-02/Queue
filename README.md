# Queue

AI-powered social media scheduler. Compose once, schedule everywhere.

This repo is split into two independent projects:

```
queue-app/
  frontend/   React + Vite + Tailwind (marketing site + dashboard app)
  backend/    Node.js + Express + MongoDB API
```

## Quick start

**1. Clone and Setup Environment**
```bash
git clone <repository_url>
cd queue-app
```

**2. Backend**
```bash
cd backend
npm install
cp .env.example .env     # Review and fill in all variables according to the placeholders
npm run dev               # http://localhost:5000
```

**3. Frontend**
```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL should point at the backend above
npm run dev                # http://localhost:5173
```

Visit `http://localhost:5173`, sign up, and you'll land in the dashboard.

## Running Tests
To verify functionality, a comprehensive testing playbook is included. Open `01-TESTING-PLAYBOOK.md` and follow the steps in order to validate authentication, account connection, post scheduling, retries, and AI generation.

## What's inside

- **Landing page** — hero, features, pricing, testimonials
- **Auth** — real signup/login backed by JWT + MongoDB
- **Dashboard** — overview stats, recent posts
- **Schedule Post** — composer, platform picker, calendar + time picker, upcoming queue and published history
- **Analytics** — engagement totals and a posts-by-platform chart
- **AI Post Generator** — writes captions (uses an LLM provider if `LLM_API_KEY` is set, otherwise a built-in template generator)
- **Account** — profile + connect/disconnect social accounts

## Going live with real social posting

The backend is structured so each platform's actual publishing call is
written out (commented) and ready to enable — see
`backend/src/services/socialProviders/`. Until you add real OAuth apps and
API keys, OAuth account connection and the actual final social network publishing are simulated.
Everything else is real: the MongoDB database, the backend logic, validation, cron jobs, background retries, and AI generation (when a key is provided).

See `frontend/README.md` and `backend/README.md` for more detail on each half.
