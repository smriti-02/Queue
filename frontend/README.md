# Queue — Frontend

React + Vite + Tailwind v4.

## Setup

```bash
npm install
cp .env.example .env   # VITE_API_URL, defaults to http://localhost:5000/api
npm run dev             # http://localhost:5173
```

## Structure

```
src/
  pages/
    Home.jsx                 landing page
    Login.jsx                sign in / sign up
    dashboard/
      Dashboard.jsx           overview stats + recent posts
      SchedulePost.jsx        composer, calendar/time picker, upcoming + history
      Analytics.jsx           engagement + posts-by-platform chart (recharts)
      AIGenerator.jsx         AI caption generator
      Account.jsx             profile + connected social accounts
  components/
    Home/                     landing page sections (Hero, Features, Pricing, ...)
    Dashboard/                DashboardLayout (sidebar), MiniCalendar
    Auth/ProtectedRoute.jsx   redirects to /login if not authenticated
  context/AuthContext.jsx     auth state, wraps the JWT stored in localStorage
  lib/api.js                  axios instance, attaches Authorization header
  assets/assets.jsx           shared PLATFORMS list (used by Account + SchedulePost)
```

Talks to the backend in `../backend` — see its README for API details.
