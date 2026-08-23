# EduBridge AI
student.diya@edubridge.ai / EduBridge@2026
**AI for Equitable Education Access** — a grounded AI tutoring, adaptive practice, and teacher-insight platform built for the hackathon challenge: *"Many students lack access to quality tutoring, doubt resolution or personalised feedback, not because content is unavailable, but because no system connects a student's specific confusion to the right explanation, at the right level, in the right language. Teachers in under-resourced schools are similarly stretched, often without a way to identify which students are falling behind until it is too late."*

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Hackathon Problem Statement](#hackathon-problem-statement)
3. [How EduBridge AI Solves the Problem](#how-edubridge-ai-solves-the-problem)
4. [Complete Feature List](#complete-feature-list)
5. [Architecture](#architecture)
6. [Technology Stack](#technology-stack)
7. [Project Folder Structure](#project-folder-structure)
8. [Prerequisites](#prerequisites)
9. [FIRST-TIME SETUP](#first-time-setup)
10. [QUICK START](#quick-start)
11. [ENVIRONMENT VARIABLES](#environment-variables)
12. [RUNNING THE PROJECT](#running-the-project)
13. [How the Three Services Communicate](#how-the-three-services-communicate)
14. [How RAG, Embeddings, and Citations Work](#how-rag-embeddings-and-citations-work)
15. [How Student Mastery Is Calculated](#how-student-mastery-is-calculated)
16. [How Adaptive Practice Works](#how-adaptive-practice-works)
17. [How Risk Scores Are Calculated](#how-risk-scores-are-calculated)
18. [How the Teacher Insight Engine Works](#how-the-teacher-insight-engine-works)
19. [Adding Educational Content](#adding-educational-content)
20. [User Workflows](#user-workflows)
21. [Demo Accounts](#demo-accounts)
22. [Changing the Gemini Model](#changing-the-gemini-model)
23. [Resetting and Reseeding the Database](#resetting-and-reseeding-the-database)
24. [Deployment & Production Configuration](#deployment--production-configuration)
25. [Security Notes](#security-notes)
26. [TROUBLESHOOTING](#troubleshooting)
27. [HACKATHON DEMO FLOW](#hackathon-demo-flow)

---

## Project Overview

EduBridge AI is one coherent platform combining:

- A **grounded AI doubt-solving tutor** (RAG over a real knowledge base, never fabricated citations)
- **Topic-level mastery tracking** (not just one overall score)
- **Adaptive practice generation** targeted at a student's weakest topics
- **Multilingual explanations** (English, Hindi, Gujarati) at three difficulty levels
- **Explainable teacher-facing risk scoring** and **misconception detection**
- **Admin-managed knowledge base ingestion** from open/public PDF educational content

It was built end-to-end for this hackathon: full source code, database schema and migrations, seed data, and setup documentation — no partial snippets, no manual file creation required.

## Hackathon Problem Statement

> Many students lack access to quality tutoring, doubt resolution or personalised feedback, not because content is unavailable, but because no system connects a student's specific confusion to the right explanation, at the right level, in the right language. Teachers in under-resourced schools are similarly stretched, often without a way to identify which students are falling behind until it is too late.

## How EduBridge AI Solves the Problem

- **Connects confusion to explanation**: a student describes their doubt in plain language; the system retrieves the actually-relevant chunks of educational content via semantic search (pgvector) and asks Gemini to explain using *only* that retrieved material.
- **Right level**: every explanation is generated at Beginner, Intermediate, or Advanced depth, chosen by the student or inferred from their mastery.
- **Right language**: English, Hindi, or Gujarati, selectable per-question.
- **Falling behind, before it's too late**: the teacher-facing risk engine computes an explainable HIGH/MEDIUM/LOW score from real signals (accuracy, consecutive mistakes, inactivity, prerequisite gaps) — with the *reasons* always shown, not just a number.

## Complete Feature List

**Student**
- Registration/login, profile, preferred language & educational level
- Subject/topic browsing
- Diagnostic assessment → topic-level mastery baseline
- Grounded AI doubt solving with citations (or an honest "insufficient context" response)
- Adaptive, difficulty-scaled practice generation
- Quiz participation with immediate grading
- Mistake review
- Learning recommendations (explainable, derived from mastery data)
- Topic-by-topic progress tracking with the "bridge path" mastery visualization
- Doubt history

**Teacher**
- Class management, student roster
- Per-student performance & topic mastery
- Students-needing-attention view, sorted by risk
- Explainable risk scores (HIGH/MEDIUM/LOW with plain-language reasons)
- Common misconception detection with affected-student counts and intervention suggestions

**Admin**
- User management (activate/deactivate)
- Educational document upload (PDF) and knowledge-base ingestion
- Subject/topic curriculum management

## Architecture

```
+-------------------+     REST/JSON      +--------------------+     REST/JSON      +---------------------+
|  React Frontend   | -----------------> |  Node/Express API   | -----------------> |  Python/FastAPI AI   |
|  (Vite + TS)       | <----------------- |  (TypeScript)        | <----------------- |  Service (RAG)        |
+-------------------+                     +----------+-----------+                    +----------+------------+
                                                       |                                          |
                                                       | Prisma ORM                                | psycopg + pgvector
                                                       v                                          v
                                          +--------------------------------------------------------------+
                                          |               PostgreSQL + pgvector (remote)                  |
                                          +--------------------------------------------------------------+
                                                                                                  |
                                                                                                  v
                                                                                        +--------------------+
                                                                                        |   Gemini API         |
                                                                                        |  (generation only)   |
                                                                                        +--------------------+
```

- **The React frontend never calls the AI service or Gemini directly.** It only ever talks to the Node backend.
- **The Node backend is the single source of truth for application data** (via Prisma) and the only caller of the Python AI service.
- **The Python AI service owns embeddings, retrieval, and all Gemini calls**, and writes vector data directly into the same PostgreSQL database via `psycopg`/`pgvector`.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components, React Router, Axios, Recharts |
| Backend | Node.js, Express, TypeScript, Prisma ORM, Zod, JWT, bcrypt |
| AI/RAG service | Python 3.11+, FastAPI, Sentence Transformers, PyMuPDF, psycopg + pgvector, Google Gemini API |
| Database | PostgreSQL 15+ with the `pgvector` extension |

---

## Project Folder Structure

```
edubridge-ai/
├── README.md
├── package.json                  # root workspace scripts
├── .gitignore
├── frontend/                     # React + TypeScript + Vite
│   ├── .env.example
│   ├── package.json
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx / App.tsx / index.css
│       ├── components/{ui,layout,student,teacher,admin,ai,shared}/
│       ├── context/AuthContext.tsx
│       ├── hooks/
│       ├── lib/{api.ts,utils.ts}
│       ├── pages/{auth,student,teacher,admin}/
│       ├── routes/ProtectedRoute.tsx
│       └── types/index.ts
├── backend/                      # Node.js + Express + TypeScript
│   ├── .env.example
│   ├── package.json / tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── migrations/20260101000000_init/migration.sql
│   └── src/
│       ├── app.ts / server.ts
│       ├── config/{env.ts,prisma.ts,logger.ts}
│       ├── controllers/
│       ├── services/               # business logic incl. mastery + risk engines
│       ├── middleware/{auth,validate,errorHandler,upload}.middleware.ts
│       ├── routes/
│       ├── validation/
│       └── utils/
├── ai-service/                   # Python + FastAPI
│   ├── .env.example
│   ├── requirements.txt
│   ├── scripts/run_dev.sh
│   └── app/
│       ├── main.py
│       ├── core/{config.py,database.py}
│       ├── routers/ai_routes.py
│       ├── schemas/ai_schemas.py
│       └── services/
│           ├── gemini_service.py       # isolated Gemini integration
│           ├── embedding_service.py    # local Sentence Transformers
│           ├── ingestion_service.py    # PDF -> chunks -> embeddings
│           ├── retrieval_service.py    # pgvector similarity search
│           ├── rag_service.py          # RAG orchestration
│           ├── practice_generation_service.py
│           └── answer_analysis_service.py
└── docs/
```

---

## Prerequisites

Install the following on your machine before starting:

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 18.18+ (20 LTS recommended) | nodejs.org |
| npm | 9+ (bundled with Node) | |
| Python | 3.11+ | python.org |
| pip | bundled with Python | |
| Git | any recent version | to clone/manage the project |
| PostgreSQL | 15+ | can be local or **remote** (see below) |
| pgvector extension | 0.5+ | must be installed on the PostgreSQL server |
| Docker | optional | only if you prefer running Postgres in a container |

**This project uses a remote PostgreSQL setup by design** (the prompt specifies Postgres hosted on another laptop/server). Everything is driven by a single `DATABASE_URL` — local and remote work identically as long as the connection string is reachable from the machine running the backend and AI service.

---

## FIRST-TIME SETUP

Follow these steps exactly, in order, on a completely fresh machine.

### 1. Install prerequisites
Install Node.js 18.18+, Python 3.11+, Git, and have access to a PostgreSQL 15+ server (local or remote) with permission to install extensions.

### 2. Extract the project
Extract `edubridge-ai-complete.zip`. You should have a folder named `edubridge-ai/` containing `frontend/`, `backend/`, `ai-service/`, and this `README.md`.

### 3. Prepare PostgreSQL and enable pgvector

Connect to your PostgreSQL server (local or remote) using `psql` or any client, then create a database and enable the extension:

```sql
CREATE DATABASE edubridge;
\c edubridge
CREATE EXTENSION IF NOT EXISTS vector;
```

> If pgvector is not installed on the server itself, you must install it there first (it is a server-side extension, not a client library). On Debian/Ubuntu: `sudo apt install postgresql-15-pgvector` (adjust version). On macOS with Homebrew: `brew install pgvector`. Managed cloud providers (Supabase, Neon, Timescale, RDS with extensions enabled) typically support `CREATE EXTENSION vector` directly — check your provider's docs if the command fails.

### 4. Configure remote PostgreSQL connectivity

If PostgreSQL is running on another laptop/server on your network:

1. On the **PostgreSQL server machine**, edit `postgresql.conf` and set:
   ```
   listen_addresses = '*'
   ```
2. Edit `pg_hba.conf` and add a line allowing connections from your backend machine's IP/subnet, e.g.:
   ```
   host    edubridge    edubridge_user    192.168.1.0/24    scram-sha-256
   ```
3. Restart PostgreSQL on the server machine.
4. Ensure the server's firewall allows inbound connections on port `5432` from your backend machine.
5. Create the application user and grant privileges:
   ```sql
   CREATE USER edubridge_user WITH PASSWORD 'choose-a-strong-password';
   GRANT ALL PRIVILEGES ON DATABASE edubridge TO edubridge_user;
   ```
6. Your `DATABASE_URL` (used in **both** `backend/.env` and `ai-service/.env`) will look like:
   ```
   postgresql://edubridge_user:choose-a-strong-password@192.168.1.50:5432/edubridge?schema=public
   ```
   Replace `192.168.1.50` with the actual IP of the PostgreSQL server machine.

### 5. Get a Gemini API key

1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with a Google account
3. Click **"Create API key"** (choose or create a Google Cloud project if prompted)
4. Copy the generated key — you will paste it into `ai-service/.env` in step 8

### 6. Configure the backend

```bash
cd edubridge-ai/backend
cp .env.example .env
```

Open `backend/.env` and set:
- `DATABASE_URL` — your connection string from step 4
- `JWT_SECRET` — any long random string (e.g. generate with `openssl rand -base64 48`)
- Leave the rest at their defaults unless you're changing ports

### 7. Install backend dependencies, generate Prisma client, run migrations, seed

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

> `prisma migrate deploy` applies the included migration (`prisma/migrations/20260101000000_init/migration.sql`), which creates the pgvector extension (if not already enabled), all tables, enums, indexes, and the IVFFlat vector index. `npm run prisma:seed` populates realistic demo data (see [Demo Accounts](#demo-accounts)).

### 8. Configure the AI service

```bash
cd ../ai-service
cp .env.example .env
```

Open `ai-service/.env` and set:
- `DATABASE_URL` — the **same** connection string as `backend/.env`
- `GEMINI_API_KEY` — the key from step 5
- `GEMINI_MODEL` — leave as `gemini-1.5-flash` or change to whatever model is available to your account (see [Changing the Gemini Model](#changing-the-gemini-model))

### 9. Create a Python virtual environment and install dependencies

macOS/Linux:
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Windows (PowerShell):
```powershell
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

> The first run will download the `all-MiniLM-L6-v2` Sentence Transformers model (~90MB) automatically and cache it locally.

### 10. Configure the frontend

```bash
cd ../frontend
cp .env.example .env
npm install
```

`frontend/.env` only needs `VITE_BACKEND_URL` (defaults to `http://localhost:4000`, correct for local dev).

### 11. Start all three services

Open three terminals:

```bash
# Terminal 1 - AI service
cd edubridge-ai/ai-service
source venv/bin/activate   # Windows: venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000

# Terminal 2 - Backend
cd edubridge-ai/backend
npm run dev

# Terminal 3 - Frontend
cd edubridge-ai/frontend
npm run dev
```

### 12. Open the app

Visit **http://localhost:5173** and log in with a demo account (see [Demo Accounts](#demo-accounts)), or register a new one.

---

## QUICK START

Once prerequisites are installed and `.env` files are configured (steps 6, 8, 10 above):

```bash
# From the edubridge-ai/ root
npm run install:all              # installs backend + frontend deps

cd backend && npx prisma generate && npx prisma migrate deploy && npm run prisma:seed && cd ..

cd ai-service && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cd ..

# Then in 3 separate terminals:
cd ai-service && source venv/bin/activate && uvicorn app.main:app --reload --port 8000
cd backend && npm run dev
cd frontend && npm run dev
```

---

## ENVIRONMENT VARIABLES

### `backend/.env`

| Variable | Description |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | Port the Express server listens on (default `4000`) |
| `DATABASE_URL` | PostgreSQL connection string (local or remote) |
| `JWT_SECRET` | Secret used to sign auth tokens — use a long random value |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `AI_SERVICE_URL` | Base URL of the Python AI service (default `http://localhost:8000`) |
| `AI_SERVICE_TIMEOUT_MS` | Timeout for calls to the AI service |
| `FRONTEND_URL` | URL of the React app (used in CORS/reference) |
| `BACKEND_URL` | This service's own public URL (for reference/logging) |
| `CORS_ORIGIN` | Allowed origin for browser requests (should match `FRONTEND_URL`) |
| `UPLOAD_DIR` | Local folder for uploaded PDFs before ingestion |
| `MAX_UPLOAD_SIZE_MB` | Max PDF upload size |

### `ai-service/.env`

| Variable | Description |
|---|---|
| `AI_SERVICE_PORT` / `AI_SERVICE_HOST` | Where FastAPI/uvicorn listens |
| `ENVIRONMENT` | `development` or `production` |
| `DATABASE_URL` | **Must match** `backend/.env`'s value — same database |
| `GEMINI_API_KEY` | Your key from Google AI Studio — **never commit this** |
| `GEMINI_MODEL` | Model string, e.g. `gemini-1.5-flash` — change anytime without touching code |
| `GEMINI_TIMEOUT_SECONDS` | Per-request Gemini timeout |
| `GEMINI_MAX_RETRIES` | Retry attempts on transient failure |
| `EMBEDDING_MODEL` | Sentence Transformers model name (default `all-MiniLM-L6-v2`) |
| `EMBEDDING_DIMENSION` | Must match the model's output dimension (384 for the default model) and the `vector(384)` column in the Prisma schema/migration if changed |
| `CHUNK_SIZE_TOKENS` / `CHUNK_OVERLAP_TOKENS` | PDF ingestion chunking strategy |
| `RETRIEVAL_TOP_K` | How many chunks to retrieve per query |
| `RETRIEVAL_MIN_SIMILARITY` | Minimum cosine similarity to treat a chunk as relevant (below this, the AI reports insufficient context instead of guessing) |
| `BACKEND_URL` | Used for CORS — only the Node backend should call this service |

### `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_BACKEND_URL` | URL of the Node backend API (default `http://localhost:4000`) |

**The frontend never has, needs, or should have a Gemini API key.**

---

## RUNNING THE PROJECT

| Service | Command | Default port |
|---|---|---|
| AI service | `uvicorn app.main:app --reload --port 8000` (from `ai-service/`, venv active) | 8000 |
| Backend | `npm run dev` (from `backend/`) | 4000 |
| Frontend | `npm run dev` (from `frontend/`) | 5173 |

To change a port: update the relevant `.env` variable (`AI_SERVICE_PORT`, `PORT`, or Vite's `--port` flag / `vite.config.ts`), and update `AI_SERVICE_URL` / `VITE_BACKEND_URL` in the dependent service's `.env` accordingly.

**Production builds:**
```bash
# Backend
cd backend && npm run build && npm start

# Frontend
cd frontend && npm run build   # outputs static files to frontend/dist -- serve with any static host
```

---

## How the Three Services Communicate

1. **Frontend → Backend**: React calls the Node API at `VITE_BACKEND_URL/api/...` using Axios, with a JWT bearer token attached after login. The frontend has no knowledge of the AI service's existence.
2. **Backend → AI service**: Node's `src/services/aiServiceClient.ts` makes internal HTTP calls to `AI_SERVICE_URL/ai/...`. This is the *only* path into the AI service. Timeouts and failures are caught and turned into clean HTTP error responses (e.g. 503 if the AI service is unreachable) rather than crashing the request.
3. **AI service → PostgreSQL**: the Python service connects directly to the same `DATABASE_URL` using `psycopg` (not Prisma) specifically to read/write `document_chunks.embedding`, since pgvector operations are most naturally expressed in raw SQL with the `pgvector` Python adapter.
4. **AI service → Gemini**: isolated entirely inside `ai-service/app/services/gemini_service.py`. No other file constructs a Gemini client or reads `GEMINI_API_KEY` directly.

## How RAG, Embeddings, and Citations Work

**Ingestion (Admin uploads a PDF):**
```
PDF file --> PyMuPDF text extraction (per page)
         --> cleaning (whitespace/hyphenation normalization)
         --> chunking (word-window, ~350 tokens, 50-token overlap, configurable)
         --> local embedding (Sentence Transformers, all-MiniLM-L6-v2, 384-dim)
         --> stored in document_chunks.embedding (pgvector column)
```

**Doubt-solving (Student asks a question):**
```
Student question --> query string built (topic name + question)
                  --> embedded locally (same Sentence Transformers model)
                  --> pgvector cosine similarity search (top-K, min-similarity filtered)
                  --> if chunks found: build a prompt containing ONLY that retrieved text
                      + student context (mastery, recent mistakes, difficulty, language)
                  --> Gemini generates the explanation grounded in that prompt
                  --> citations returned = exactly the chunks retrieved (title, author/org,
                      page number, source URL) -- never invented
                  --> if NO chunks clear the similarity threshold: the system returns an
                      honest "insufficient context" response instead of guessing
```

This is why citations can be trusted: `ai-service/app/services/rag_service.py` builds the citations list directly from the rows returned by `retrieve_relevant_chunks()` — Gemini's output text is never parsed for source claims, so it cannot introduce a source that wasn't actually retrieved.

## How Student Mastery Is Calculated

Implemented in `backend/src/services/mastery.service.ts`. Mastery per topic is a **recency-weighted rolling average**, not a black box:

```
new_mastery = previous_mastery * (1 - 0.35) + (attempt_correct ? 100 : 0) * 0.35
```

- The newest attempt has a 35% influence on the score; history is retained, not discarded.
- `consecutiveWrong` resets to 0 on a correct answer and increments on each miss — this feeds directly into both the recommendation engine and the risk engine.
- The very first attempt on a topic sets the baseline directly (100 or 0).

This keeps the calculation fully explainable to a judge or teacher, deliberately avoiding an opaque ML model for something that needs to be simple to justify.

## How Adaptive Practice Works

Implemented in `backend/src/services/practice.service.ts`:

1. If no topic is specified, the student's **lowest-mastery tracked topic** is selected automatically.
2. Difficulty is chosen by `mastery.service.ts`'s `suggestNextDifficulty()`:
   - 2+ consecutive wrong answers → force **Beginner** (easier prerequisite-style questions)
   - mastery ≥ 75% → **Advanced**
   - mastery ≥ 45% → **Intermediate**
   - otherwise → **Beginner**
3. Existing bank questions at that difficulty are used first; only the shortfall is generated fresh via Gemini (`ai-service/app/services/practice_generation_service.py`), which validates structure (has options, correct answer is among options, non-empty fields) before ever storing or returning a generated question.

## How Risk Scores Are Calculated

Implemented in `backend/src/services/riskEngine.service.ts` — a fully deterministic, point-based, explainable model (no opaque ML):

| Signal | Points | Example reason text shown to teacher |
|---|---|---|
| Average quiz score < 50% | +35 | "Average quiz score is 45%, below the 50% risk threshold." |
| Average quiz score 50-65% | +15 | "Average quiz score is 62%, moderately below target." |
| Weakest topic mastery < 40% | +30 | "Linear Equations mastery is 31%, the lowest among tracked topics." |
| Weakest topic mastery 40-55% | +12 | ... |
| 4+ consecutive wrong attempts | +25 | "4 consecutive incorrect attempts recorded in Linear Equations." |
| 2-3 consecutive wrong attempts | +10 | ... |
| No activity in 5+ days | +15 | "No practice activity in the last 6 days, indicating disengagement." |
| Prerequisite topic also weak | +10 | "Algebra Basics (a prerequisite for Linear Equations) is below target at 45%." |

Score is capped at 100. **HIGH** ≥ 65, **MEDIUM** ≥ 35, else **LOW**. Every contributing reason is stored verbatim in `student_risk_scores.reasons` (JSON array) and displayed to the teacher — never just a bare number.

## How the Teacher Insight Engine Works

- **Risk overview** (`/teacher/insights/risk-overview`): aggregates the latest risk score per student across all of a teacher's classes into HIGH/MEDIUM/LOW buckets.
- **Student detail** (`/teacher/students/:id`): full mastery breakdown, risk history, recent doubts, and recent attempts for one student, with an ownership check (a teacher can only view students in their own classes).
- **Misconception detection** (`/teacher/insights/misconceptions`): surfaces repeated incorrect-answer patterns (seeded deterministically for the demo; in a full production build this would run a periodic job grouping `quiz_answers` by question and clustering common wrong answers). Each entry includes the affected-student count and a concrete intervention suggestion.

## Adding Educational Content

The knowledge base ships with **metadata only** for a few example open-license sources (NCERT, OpenStax, CK-12) so the seed data demonstrates citations without redistributing copyrighted textbook text. To add real, ingestible content:

1. Log in as an **Admin** (`admin@edubridge.ai`, see [Demo Accounts](#demo-accounts)).
2. Go to **Documents** in the admin sidebar.
3. Fill in title, author/organization, source URL, and subject, then upload a PDF.
   - Use only PDFs you have the legal right to use: public-domain texts, CC-licensed OER (OpenStax, CK-12, NCERT open textbooks, Wikibooks, etc.), or your own material.
4. Click **Ingest** next to the newly uploaded document. This calls `POST /admin/documents/:id/ingest`, which triggers the Node backend to call the AI service's `/ai/ingest-document` endpoint, running the full PDF → chunks → embeddings pipeline described above.
5. Once status shows **Ready**, the document's chunks are searchable by the AI tutor immediately.

## User Workflows

**Student**: Register/login → (optional) take a Diagnostic Assessment for a subject → view Dashboard for mastery + recommendations → ask the AI Tutor a doubt → review citations → do adaptive Practice → check Progress → review Doubt History / Mistakes.

**Teacher**: Login → Overview (see classes) → Students (roster with mastery + risk) → click a student for full detail and risk reasons → Risk Insights for a cross-class view → Misconceptions for pattern-level intervention ideas.

**Admin**: Login → Overview (platform stats) → Users (activate/deactivate accounts) → Documents (upload + ingest PDFs) → Subjects & Topics (curriculum structure).

## Demo Accounts

Seeded by `backend/prisma/seed.ts`. **All demo accounts share the same password below** — change or remove these before any real deployment.

| Role | Email | Notes |
|---|---|---|
| Admin | `admin@edubridge.ai` | |
| Teacher | `teacher.priya@edubridge.ai` | Mathematics, Grade 8A |
| Teacher | `teacher.arjun@edubridge.ai` | Science, Grade 9B |
| Student | `student.aarav@edubridge.ai` | Steady performer (LOW risk) |
| Student | `student.diya@edubridge.ai` | **HIGH risk demo case** — weak in Linear Equations |
| Student | `student.karan@edubridge.ai` | **HIGH risk demo case** — broadly struggling, inactive |
| Student | `student.sneha@edubridge.ai` | Advanced performer |
| Student | `student.rohan@edubridge.ai`, `student.meera@edubridge.ai`, `student.vivaan@edubridge.ai`, `student.ananya@edubridge.ai` | Varied mastery profiles (MEDIUM/LOW risk) |

**Password for all demo accounts:** `EduBridge@2026`

## Changing the Gemini Model

Edit **one value**: `GEMINI_MODEL` in `ai-service/.env`. No code changes are needed anywhere — every Gemini call reads this value through `ai-service/app/core/config.py`. If your API key's available models differ (check at https://aistudio.google.com), just update this variable and restart the AI service.

## Resetting and Reseeding the Database

```bash
cd backend
npx prisma migrate reset   # drops all data, reapplies migrations, then runs the seed automatically
```

To reseed without resetting the schema:
```bash
npm run prisma:seed
```
(the seed script clears and repopulates all application tables safely, respecting foreign key order)

## Deployment & Production Configuration

- Set `NODE_ENV=production` and `ENVIRONMENT=production` in the backend/AI service `.env` files.
- Build the backend (`npm run build`) and run the compiled output (`npm start`) behind a process manager (pm2, systemd) or container.
- Build the frontend (`npm run build`) and serve `frontend/dist` via any static host/CDN (Nginx, Vercel, Netlify, S3+CloudFront). Set `VITE_BACKEND_URL` to your deployed backend's public URL **before building** (Vite inlines env vars at build time).
- Run the AI service with a production ASGI setup, e.g. `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2` behind a reverse proxy, or via `gunicorn -k uvicorn.workers.UvicornWorker`.
- Use a strong, unique `JWT_SECRET` and rotate it if ever exposed.
- Restrict `CORS_ORIGIN` (backend) and the AI service's CORS (`BACKEND_URL`) to your real deployed origins — do not leave them at `localhost` in production.
- Use TLS/SSL for all three services and for the PostgreSQL connection (`?sslmode=require` in `DATABASE_URL` for most managed providers).
- Store all secrets (`JWT_SECRET`, `GEMINI_API_KEY`, `DATABASE_URL`) in your platform's secret manager, never in committed files.

## Security Notes

- Passwords are hashed with bcrypt (10 rounds) — never stored or logged in plaintext.
- JWTs are signed with `JWT_SECRET` and expire after `JWT_EXPIRES_IN` (default 7 days).
- Role-based access control is enforced server-side on every protected route (`requireRole` middleware) — the frontend's route guards are a UX convenience, not the security boundary.
- The Gemini API key lives **only** in `ai-service/.env` and is never sent to, or reachable from, the browser.
- Uploaded PDFs are restricted to `application/pdf` MIME type and a configurable max size (`MAX_UPLOAD_SIZE_MB`).
- Demo account passwords are intentionally simple and clearly documented as demo-only — replace them (or disable the seeded accounts) before any real/public deployment.

---

## TROUBLESHOOTING

**"Failed to fetch checksum" / "Failed to fetch the engine file" during `prisma generate`**
This means the machine running the command cannot reach `binaries.prisma.sh` (a network/firewall/proxy restriction). Prisma's query engine binary is downloaded from this domain the first time `prisma generate` runs. Ensure outbound HTTPS to `binaries.prisma.sh` is allowed, or set `PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1` as a fallback (only for environments with restricted checksum verification, not full network blocks). On a normal developer machine or CI runner with standard internet access, this step works without any special configuration.

**PostgreSQL connection troubleshooting**
- `Error: P1001: Can't reach database server` — check the host/port in `DATABASE_URL`, confirm the PostgreSQL server is running, and confirm firewall/`pg_hba.conf` rules allow your machine's IP (see [step 4](#4-configure-remote-postgresql-connectivity)).
- `password authentication failed` — verify username/password in `DATABASE_URL` match what you created with `CREATE USER`.
- Connection works via `psql` but not from the app — double check you copied the exact same connection string into both `backend/.env` and `ai-service/.env`, including `?schema=public` if used.

**pgvector troubleshooting**
- `ERROR: type "vector" does not exist` — the extension isn't enabled on this database. Run `CREATE EXTENSION IF NOT EXISTS vector;` while connected to the correct database (not just the server).
- `ERROR: extension "vector" is not available` — pgvector isn't installed on the PostgreSQL server itself; install the server-side package (see [step 3](#3-prepare-postgresql-and-enable-pgvector)) before creating the extension.

**Prisma troubleshooting**
- `Migration ... failed to apply cleanly` — ensure the target database is empty/matches expectations, or run `npx prisma migrate reset` on a database you're OK wiping.
- Prisma Client types seem stale after schema edits — re-run `npx prisma generate`.

**Gemini API configuration issues**
- `GEMINI_API_KEY is not configured` errors in AI service logs — confirm `ai-service/.env` has a real key and the service was restarted after editing `.env`.
- `429` / quota errors — you've hit your API tier's rate or quota limit; wait, or switch `GEMINI_MODEL` to a model with more available quota on your account.
- Model not found — the `GEMINI_MODEL` value isn't available to your account/key. Check available models at https://aistudio.google.com and update the variable.

**CORS issues**
- Browser console shows a CORS error calling the backend — confirm `CORS_ORIGIN` in `backend/.env` exactly matches the frontend's origin (including protocol and port), then restart the backend.
- Backend calling AI service is blocked — confirm `BACKEND_URL` in `ai-service/.env` matches where the Node backend actually runs.

**Python dependency issues**
- `ModuleNotFoundError` — confirm your virtual environment is activated (`source venv/bin/activate` / `venv\Scripts\Activate.ps1`) before running `pip install -r requirements.txt` and before starting `uvicorn`.
- `sentence-transformers` install is slow / large — this is expected; it pulls in PyTorch. Ensure you have a stable connection and sufficient disk space (~2-3GB).
- PyMuPDF import errors (`fitz`) — reinstall with `pip install --force-reinstall PyMuPDF`.

**Port conflicts**
- `EADDRINUSE` (Node) or `[Errno 48] Address already in use` (Python) — another process is using that port. Either stop it, or change the relevant port variable (`PORT`, `AI_SERVICE_PORT`, or Vite's port) and update the dependent `.env` URLs.

**Windows PowerShell specifics**
- Activate the Python venv with `venv\Scripts\Activate.ps1` (not the `source` syntax).
- If script execution is blocked, run PowerShell as Administrator once and execute: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- Use `copy .env.example .env` instead of `cp` if not using Git Bash/WSL.

---

## HACKATHON DEMO FLOW

A suggested 5-minute walkthrough:

1. **Landing page** — show the mission framing (equitable education access), then log in as `student.diya@edubridge.ai`.
2. **Student dashboard** — point out topic-level mastery (not one score) and the "bridge path" visualization; note the recommendation flagging Linear Equations.
3. **AI Tutor** — ask: *"I don't understand how equations with variables on both sides work."* Show the step-by-step grounded explanation and its real citation (NCERT, page 42) — emphasize this is retrieved, not invented.
4. **Practice** — generate a practice set; show it's targeted at the weakest topic and the difficulty is Beginner because of Diya's recent consecutive misses.
5. **Switch to teacher** — log in as `teacher.priya@edubridge.ai`. Open **Students**, sort by risk, click into Diya.
6. **Explainable risk** — show the HIGH RISK reasons list (45% average score, 31% Linear Equations mastery, 4 consecutive wrong attempts) — emphasize this is transparent, not a black box.
7. **Misconceptions** — show the detected pattern (subtracting from only one side of an equation) with the affected-student count and intervention suggestion.
8. **Admin (optional)** — log in as `admin@edubridge.ai`, show the Documents page and explain the ingestion pipeline (PDF → chunks → embeddings → pgvector) that powers the citations shown earlier.

---

*Built for the "AI for Equitable Education Access" hackathon challenge. All demo educational content metadata references open/public sources (NCERT open textbooks, OpenStax under CC BY 4.0, CK-12 under CC BY-NC 3.0) — no copyrighted textbook text is redistributed in this repository.*

