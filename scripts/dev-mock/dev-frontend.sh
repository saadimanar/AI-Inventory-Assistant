#!/usr/bin/env bash
# Run the Next.js dev server against the local mock-auth stack
# (docker compose -f docker-compose.dev.yml up -d).
#
# Variables set here take precedence over frontend/.env.local, so your real
# Supabase settings stay untouched and unused for this run. Empty Supabase vars
# make the app skip Supabase login; the API treats every request as the seeded
# mock user "Jane Demo".
set -euo pipefail
cd "$(dirname "$0")/../../frontend"

if ! curl -sf http://localhost:8000/health >/dev/null; then
  echo "Mock API is not running on localhost:8000." >&2
  echo "Start it first: docker compose -f docker-compose.dev.yml up -d" >&2
  exit 1
fi

export NEXT_PUBLIC_ALLOW_MOCK_AUTH=true
export NEXT_PUBLIC_API_URL=http://localhost:8000
export NEXT_PUBLIC_SUPABASE_URL=
export NEXT_PUBLIC_SUPABASE_ANON_KEY=
exec npm run dev -- "$@"
