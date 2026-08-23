# Architecture Notes

This file supplements the root `README.md` with a few explicit design decisions
that shaped EduBridge AI's implementation.

## Why a separate Python AI service instead of calling Gemini from Node?

1. **Best tool for the job**: Python has the strongest ecosystem for embeddings
   (Sentence Transformers), PDF text extraction (PyMuPDF), and RAG tooling.
2. **Isolation of the Gemini integration**: keeping all Gemini calls inside one
   Python module (`app/services/gemini_service.py`) makes the model string,
   API key handling, and failure modes easy to audit and change in one place.
3. **Security boundary**: the Node backend — not the browser — is the only
   caller of this service, and the Python service in turn is the only piece
   of the system that ever holds `GEMINI_API_KEY`.

## Why Prisma for schema/migrations but raw psycopg for vector operations?

Prisma does not yet have first-class support for pgvector similarity operators
(`<=>`, `<->`, `<#>`) in its query builder. Rather than fight the ORM, the
Prisma schema still defines the `document_chunks.embedding` column (as
`Unsupported("vector(384)")`) so it participates in migrations, foreign keys,
and `prisma studio` inspection — but the actual similarity search and
embedding writes happen through raw SQL in the Python service, which has
first-class `pgvector` Python bindings. Node/Prisma remains the single source
of truth for the schema; Python is a specialized, narrowly-scoped writer to
one column.

## Why a deterministic risk engine instead of an ML classifier?

The brief explicitly calls for an explainable system where teachers can see
*why* a student is flagged, not just a score. A hand-tuned, point-based
deterministic model (see `backend/src/services/riskEngine.service.ts`)
guarantees every score change traces to a specific, human-readable reason
with no training data requirement and no risk of an opaque model amplifying
bias in ways that are hard to detect in a hackathon-scale dataset.

## Why local embeddings but cloud generation?

Sentence Transformers running locally means embedding calls are free, fast,
and unlimited by API quota — appropriate given embeddings are called on every
retrieval and every document ingestion. Gemini is reserved for generation
tasks (explanations, practice questions, misconception hints) where its
language quality genuinely matters and call volume is naturally much lower
(one call per student question or practice-set generation, not one call per
retrieval candidate).
