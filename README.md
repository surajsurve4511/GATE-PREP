# GATE-PREP — Free Open-Source GATE CS & DA Exam Preparation, Mock CBT & Mobile Study OS

[![License: AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Web: React + Vite](https://img.shields.io/badge/Web-React%20%7C%20Vite-blue.svg)](gate-prep-app/client/)
[![Mobile: Flutter](https://img.shields.io/badge/Mobile-Flutter%20Android%2FiOS-02569B.svg)](mobile/)
[![Backend: Node.js + PostgreSQL](https://img.shields.io/badge/Backend-Node.js%20%7C%20PostgreSQL-green.svg)](gate-prep-app/server/)

![GATE-PREP Architecture](docs/architecture.png)

**GATE-PREP** is a **free, open-source, full-stack exam preparation operating system** built for **GATE Computer Science (CS)** and **GATE Data Science & Artificial Intelligence (DA)** aspirants. Combining a **React Web App**, a **Flutter Android/iOS Mobile App (`mobile/`)**, a **Node.js + PostgreSQL Backend**, a **Realistic Computer-Based Test (CBT) Mock Engine**, and an **AI Tutor & MindCoach**, GATE-PREP replaces expensive commercial test-series and coaching portals with a zero-cost, self-hosted platform.

---

## Problem Statement & Societal Impact

- **The Problem:** Aspirants pay thousands of rupees for fragmented test-series portals, flashcard apps, syllabus trackers, and mentorship dashboards—often locked behind proprietary apps with zero offline support or data ownership.
- **The Solution:** **GATE-PREP** unifies syllabus mastery, spaced-repetition flashcards, realistic CBT mock exams with report-card review, study heatmaps, mentor/parent dashboards, and AI doubt solving into one free, open-source ecosystem.

---

## Theoretical Foundations & System Architecture

1. **Multi-Role Accountability Model (Student / Mentor / Parent):**
   Supports `Dashboard`, `MentorDashboard`, `ParentDashboard`, `StudentDetail`, `StudyGroups`, and real-time `NotificationBell` alerts.
2. **Computer-Based Test (CBT) Simulation Engine (`MockTests`):**
   Models real GATE exam timing, option-key selection, and automated report-card review generation.
3. **Active Recall & Consistency Telemetry:**
   Combines `Flashcards`, `Notes`, `StudyHeatmap`, `StudyPlanner`, `CalendarSyncModal`, and `MindCoach` to sustain long-term exam discipline.

```mermaid
flowchart LR
    W[React Web App] <--> API[Node.js Express API]
    M[Flutter Mobile App] <--> API
    API <--> DB[(PostgreSQL)]
    API <--> AI[AI Tutor & MindCoach]
```

---

## Feature Map & Implemented Modules

| Module | Capabilities | Location |
| :--- | :--- | :--- |
| **Web Frontend** | Dashboard, Syllabus, Library, MockTests (CBT), Flashcards, Notes, StudyPlanner, StudyHeatmap, StudyGroups, MindCoach, Mentor & Parent Dashboards | [`gate-prep-app/client/src/components/`](gate-prep-app/client/src/components/) |
| **Backend API & DB** | Express REST API + PostgreSQL schema initialization (`init.js`) | [`gate-prep-app/server/`](gate-prep-app/server/) |
| **Flutter Mobile App** | Android/iOS student app with offline demo & backend sync | [`mobile/`](mobile/README.md) |

---

## Quickstart

```bash
# 1. Clone the repository
git clone https://github.com/surajsurve4511/GATE-PREP.git
cd GATE-PREP/gate-prep-app

# 2. Install dependencies
npm run install-all

# 3. Configure PostgreSQL in server/.env, initialize DB, and run dev server
node server/create_db.js
npm run dev
# Backend: http://localhost:5000 | Frontend: http://localhost:5173
```

---

## Pending Work & Roadmap (Call for Contributors)
- [ ] **Automated CI Test Suite:** Add Vitest/Jest + Supertest + Flutter widget tests in GitHub Actions.
- [ ] **Community PYQ Bank:** Expand open-source JSON/SQL question banks for GATE CS & DA.
- [ ] **Offline-First Mobile Sync:** Bidirectional delta sync between `mobile/` and `gate-prep-app/server/`.

See [CONTRIBUTING.md](CONTRIBUTING.md) | **License:** `AGPL-3.0-or-later` ([LICENSE](LICENSE)) | **Cite:** [CITATION.cff](CITATION.cff) | **Commercial Licensing:** Contact **Suraj Prakash Surve** (`@surajsurve4511` / [surajsurve4511.github.io](https://surajsurve4511.github.io)).

**Tags:** `#gate-prep` `#gate-cs` `#gate-da` `#cbt-mock-test` `#edtech` `#react` `#flutter` `#postgresql` `#ai-tutor` `#open-source`
