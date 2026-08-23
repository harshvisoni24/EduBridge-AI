# EduBridge AI
**AI for Equitable Education Access** — a grounded AI tutoring, adaptive practice, and teacher-insight platform built for the hackathon challenge: *"Many students lack access to quality tutoring, doubt resolution or personalised feedback, not because content is unavailable, but because no system connects a student's specific confusion to the right explanation, at the right level, in the right language. Teachers in under-resourced schools are similarly stretched, often without a way to identify which students are falling behind until it is too late."*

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

