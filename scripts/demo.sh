#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/onelog-frontend"

if ! command -v poetry >/dev/null 2>&1; then
  printf 'Poetry não foi encontrado. Instale o Poetry antes de iniciar a demonstração.\n' >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  printf 'Node.js e npm não foram encontrados. Instale-os antes de iniciar a demonstração.\n' >&2
  exit 1
fi
if ! command -v curl >/dev/null 2>&1; then
  printf 'curl não foi encontrado; ele é necessário para verificar se o backend iniciou.\n' >&2
  exit 1
fi

cd "$BACKEND_DIR"
poetry install --no-interaction
poetry run flask --app run.py db upgrade
poetry run python -m scripts.seed_demo

poetry run flask --app run.py run --host 127.0.0.1 --port 5000 &
BACKEND_PID=$!
cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
  wait "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

cd "$FRONTEND_DIR"
if [[ ! -x node_modules/.bin/vite || ! -d node_modules/react-router-dom ]]; then
  npm ci
fi

for attempt in {1..30}; do
  if curl --silent --fail http://127.0.0.1:5000/api/auth/me >/dev/null; then
    break
  fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    printf 'O backend encerrou antes de ficar disponível.\n' >&2
    exit 1
  fi
  sleep 1
done
if ! curl --silent --fail http://127.0.0.1:5000/api/auth/me >/dev/null; then
  printf 'O backend não respondeu em http://127.0.0.1:5000.\n' >&2
  exit 1
fi

printf '\nDemonstração disponível em http://127.0.0.1:5173\n'
printf 'Swagger UI: http://127.0.0.1:5000/apidocs/\n'
printf 'Contas e senhas estão documentadas em backend/README.md.\n\n'
npm run dev -- --host 127.0.0.1 --strictPort
