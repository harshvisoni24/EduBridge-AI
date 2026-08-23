#!/usr/bin/env bash
# Convenience script to start the AI/RAG service in development mode.
# Run from the ai-service/ directory after activating your virtual environment.
set -e
cd "$(dirname "$0")/.."
uvicorn app.main:app --reload --host "${AI_SERVICE_HOST:-0.0.0.0}" --port "${AI_SERVICE_PORT:-8000}"
