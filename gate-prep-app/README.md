# GATE Nexus — AI Study Suite

A full-stack study and preparation app for GATE (CS & DA) and UPSC, built for Ubuntu Linux.

## Tech Stack

- **Frontend:** React 18 + Vite, Tailwind CSS
- **Backend:** Express.js (Node.js)
- **Database:** PostgreSQL
- **AI:** Google Gemini API (optional, for AI Tutor)

## Prerequisites

- **Ubuntu** (22.04 LTS or later recommended)
- **Node.js** (LTS) — installed automatically by setup if missing
- **PostgreSQL** — installed automatically by setup if missing

## Quick Start

```bash
# 1. Make scripts executable (first time only)
chmod +x setup.sh launch.sh

# 2. Run the automated setup
./setup.sh

# 3. Launch the app
./launch.sh
```

The app will be available at **http://localhost:5173**

The API server runs on **http://localhost:5000**

## Features

- 📊 **Dashboard** — Track overall progress, study streaks, and statistics
- 📅 **Study Planner** — Plan and schedule your daily study sessions
- ⏱️ **Timer** — Pomodoro-style focus timer with session tracking
- ⭐ **XP System** — Earn experience points for completing study goals
- 🔁 **Spaced Repetition** — Smart review scheduling for better retention
- 📚 **GATE Syllabus Tracker** — Interactive syllabus for CS and DA streams
- 📋 **UPSC Syllabus Tracker** — Track UPSC preparation progress
- 🤖 **AI Tutor** — Chat with Gemini-powered AI for doubt solving
- 📁 **Resources** — Manage links to books, PYQs, and web resources

## Project Structure

```
gate-prep-app/
├── client/          # React + Vite frontend
├── server/          # Express.js backend API
├── api/             # Vercel serverless functions
├── setup.sh         # Automated Ubuntu setup script
├── launch.sh        # App launcher script
└── package.json     # Root package (concurrently)
```

## Environment Variables

After running `setup.sh`, the file `server/.env` will be created with:

| Variable         | Default     | Description                  |
|------------------|-------------|------------------------------|
| `DB_HOST`        | `localhost` | PostgreSQL host              |
| `DB_USER`        | `postgres`  | PostgreSQL user              |
| `DB_PASSWORD`    | *(prompted)*| PostgreSQL password          |
| `DB_NAME`        | `gate`      | Database name                |
| `DB_PORT`        | `5432`      | PostgreSQL port              |
| `PORT`           | `5000`      | Express server port          |
| `GEMINI_API_KEY` | *(empty)*   | Google Gemini API key (optional) |
| `JWT_SECRET`     | Development fallback | Set a private signing secret for deployed accounts |

Alternatively, `DATABASE_URL` takes precedence over the individual `DB_*` settings.
The server creates or updates its PostgreSQL tables on startup using `server/db/init.js`.
The `/api/health` endpoint reports API liveness; it does not check database readiness.

## Verification

```bash
cd client
npm run lint
npm run build
```

For mobile verification and release limitations, see [`../mobile/README.md`](../mobile/README.md).

## License

Private — All rights reserved.
