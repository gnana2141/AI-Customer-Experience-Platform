#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
uv sync --frozen
npm --prefix frontend ci --ignore-scripts --no-fund
uv run alembic upgrade head
uv run python -m scripts.setup_demo
printf '\nSolveMeld: http://127.0.0.1:3000\nStaff credentials: .demo-credentials.json\nCustomer chat: http://127.0.0.1:3000/chat\n\n'
uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 &
api_pid=$!
trap 'kill "$api_pid" 2>/dev/null || true' EXIT INT TERM
npm --prefix frontend run dev
