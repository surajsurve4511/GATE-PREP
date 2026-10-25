# Original User Request

## 2026-09-25T13:44:46Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: Small, focused team

Improve the user convenience of the GATE Prep application. Specifically, update the daily timetable to use a 12-hour format, verify that the content under the "library" and "pyq tracker" for the "root library" correctly opens local files, and proactively identify and implement other user convenience improvements across the app.

Working directory: /home/suraj/Suraj/MY_OS/GATE PREP
Integrity mode: demo

## Requirements

### R1. Timetable 12-hour Format
Update the daily timetable feature to display and handle times using a 12-hour format (AM/PM) instead of a 24-hour format.

### R2. Local Content Verification
Ensure that the content linked under "library" and "pyq tracker" for the "root library" correctly points to the local drive and opens successfully (e.g., in a new tab or proper viewer).

### R3. Proactive Convenience Improvements
Explore the application to identify and implement additional, self-contained user convenience improvements beyond the timetable and library links.

## Verification Resources
The user has indicated that there are existing automated test suites in the repository that should continue to pass. Use these tests to verify that changes do not break existing functionality.

## Acceptance Criteria

### Verification & Testing
- [ ] The existing test suites must pass successfully after all changes are made.
- [ ] A script or command sequence must be provided to programmatically verify that the daily timetable UI now outputs the time in AM/PM format, or an independent agent must verify the UI change against a rubric.

### Local Content
- [ ] A test or independent agent review must confirm that clicking a "library" or "pyq tracker" item for the "root library" successfully triggers the opening of the local file.

### General Improvements
- [ ] Any additional convenience improvements must be documented in a brief summary of what was changed and why it improves user experience.

## 2026-09-25T14:14:52Z

USER INTERVENTION: The user suspects that two of the currently working agents (likely the remaining explorers) have frozen. They have requested to save the current work, restart the stalled agents, and continue. Please intervene, save your state/findings, restart any stuck child processes, and proceed with the orchestrator phase.

## 2026-10-09T12:44:05Z

# Teamwork Project Prompt — Draft

Build Phase 3 (Parental Controls) for the GATE Nexus study platform. This includes a Parent Dashboard, strict enforcement of parental study rules, and an in-app notification system.

Working directory: `/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app`
Integrity mode: demo

## Requirements

### R1. Parent Dashboard UI & API
Create `server/routes/parent.js` for parent APIs and a `ParentDashboard.jsx` React component. Parents must be able to view their linked student's XP, completed topics, and recent study sessions.

### R2. Strict Rules Engine
Parents must be able to define rules (e.g., block the AI Tutor feature or set maximum daily study hours) via the UI and store them in a `parental_rules` table. The backend must intercept API requests (e.g., to `/api/chat`) via middleware and return a 403 Forbidden if a parent has blocked the feature for that student. The frontend should visually disable or hide blocked features.

### R3. In-App Notifications
Create a `parent_notifications` table. When a student attempts to access a blocked feature, or violates a defined study rule, the system must log an alert. The Parent Dashboard must display these unread notifications.

## Acceptance Criteria

### Backend Verification
- [ ] A Node.js test script `server/scripts/test_parent_api.js` successfully creates a parent user, links them to a student using the existing invite code flow, and successfully fetches the student's progress via `GET /api/parent/student-progress`.
- [ ] A Node.js test script `server/scripts/test_rule_enforcement.js` inserts a blocking rule for the AI feature into `parental_rules`. It then makes an authenticated request as the student to `POST /api/ai/chat` (or similar feature route) and asserts that the response is `403 Forbidden`.

### Frontend Verification
- [ ] The `App.jsx` sidebar correctly routes users with `role === 'PARENT'` to the `ParentDashboard` component.
- [ ] The `ParentDashboard` successfully renders the linked student's stats without console errors.

## 2026-10-09T14:15:43Z

# Teamwork Project Prompt — Draft

Build Phase 4 (Communication & Notifications) for the GATE Nexus study platform. This introduces a simple polling-based direct messaging system between students and mentors, and an in-app notification bell.

Working directory: `/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app`
Integrity mode: demo

## Requirements

### R1. Direct Messaging (Student ↔ Mentor)
Create a `messages` table and `server/routes/messages.js` APIs. Build a `Messages.jsx` React component that allows a student and their assigned mentor to chat. The UI should fetch new messages via HTTP polling (e.g., every 5 seconds) rather than WebSockets.

### R2. Global Notifications & Bell
Create a `user_notifications` table and APIs. Add a notification bell icon with an unread badge counter to the main app header (mobile and desktop). 
Wire up at least one system event to generate a notification: when a mentor assigns a new task, a notification must be created for the student.

## Acceptance Criteria

### Backend Verification
- [ ] A Node.js test script `server/scripts/test_messaging.js` successfully creates a student and mentor, links them, has the mentor send a message via `POST /api/messages`, and confirms the student retrieves it via `GET /api/messages`.
- [ ] A Node.js test script `server/scripts/test_notifications.js` confirms that creating a task via `POST /api/mentor/tasks` automatically inserts a row into `user_notifications` for the student, and that `GET /api/notifications` returns it.

### Frontend Verification
- [ ] The app header correctly renders the notification bell.
- [ ] The `Messages` component renders successfully without console errors.

## 2026-10-12T16:12:22Z

Please resume your work on Phase 4 (Communication & Notifications) following the server restart. Complete the remaining quality gates, victory audit, and final handoff.

## 2026-10-12T16:33:27Z

# Teamwork Project Prompt — Draft

Build Phase 5.1 (Mock Test Engine) for the GATE Nexus study platform. This delivers a comprehensive Computer-Based Test (CBT) simulation with GATE-specific question formats (MCQ, MSQ, NAT), custom quiz generation, automated scoring, and topic-wise analytics (Testbook parity).

Working directory: `/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app`
Integrity mode: demo

## Requirements

### R1. Database Schema & Question Bank Seeding
Create tables `mock_tests`, `test_questions`, `test_attempts`, and `test_answers`. Support:
- `MCQ`: Single choice with 1/3 negative marking.
- `MSQ`: Multiple select (all correct options must be selected, no partial marks, no negative marking).
- `NAT`: Numerical Answer Type with numeric tolerance/range checking, no negative marking.
Seed at least 25+ realistic sample questions covering GATE DA (Linear Algebra, Probability, Machine Learning, AI, Python) and GATE CS so tests and custom quizzes can be run immediately.

### R2. Test Engine REST APIs (`server/routes/tests.js`)
Build endpoints:
- `GET /api/tests`: List curated tests with difficulty, duration, and user's previous best score.
- `POST /api/tests/custom`: Generate an on-demand custom quiz given subject/topic filters and question count.
- `POST /api/tests/:id/start`: Start an attempt; returns questions while strictly omitting correct answers and explanations.
- `POST /api/tests/attempts/:id/submit`: Evaluate student responses against GATE scoring rules, record marks, and calculate accuracy.
- `GET /api/tests/attempts/:id/review`: Fetch complete solutions, student choices, correct answers, and explanations.
- `GET /api/tests/analytics`: Aggregate topic-wise accuracy and identify strong vs. weak areas across all attempts.

### R3. Authentic GATE CBT Interface (`client/src/components/MockTests.jsx`)
Build a full-featured testing UI:
- **Test Catalog**: Browse Full Mocks, Subject Tests, and generate Custom Quizzes.
- **Exam Player**:
  - Countdown timer with auto-submit upon expiry.
  - Question palette with standard GATE status colors (Answered, Not Answered, Marked for Review, Answered & Marked for Review, Not Visited).
  - Dynamic input controls based on question type (Radio for MCQ, Checkbox for MSQ, Numeric input for NAT).
  - "Save & Next", "Clear Response", "Mark for Review & Next", and "Submit".
- **Scorecard & Detailed Solutions**:
  - Summary cards (Score, Marks, Accuracy %, Time taken, Negative marks).
  - Question-by-question review with explanations and filter by (Incorrect / Correct / Unattempted).
  - Topic-wise breakdown to highlight weak areas.
- Wire into `client/src/App.jsx` sidebar as a new "Mock Tests" tab (`FileText` or `CheckSquare` icon).

## Acceptance Criteria

### Backend Verification
- [ ] A Node.js test script `server/scripts/test_mock_tests.js` passes with exit code 0:
  - Generates a custom quiz or fetches a seeded test.
  - Verifies `/start` endpoint does not leak `correct_answer` or `explanation`.
  - Submits responses verifying:
    - MCQ correct (+1) and incorrect (-0.33) scoring.
    - MSQ all-correct (+1) and partially-correct (0) scoring without negative marks.
    - NAT correct range (+1) and incorrect (0) scoring.
  - Verifies `/review` returns the full breakdown with solutions.
  - Verifies `/analytics` computes topic accuracies.

### Frontend Verification
- [ ] `App.jsx` navigation contains "Mock Tests" leading to `MockTests.jsx`.
- [ ] Production build `npm run build` in `client` passes with exit code 0.

