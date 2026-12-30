#!/usr/bin/env bash
# HOPEUP one-command launcher. Starts the whole stack with Docker Compose.
set -euo pipefail
cd "$(dirname "$0")"

command -v docker >/dev/null || { echo "Docker is required: https://docs.docker.com/get-docker/"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 required (comes with modern Docker)."; exit 1; }

[ -f .env ] || { cp .env.example .env; echo "[*] Created .env from .env.example — edit it to add Stripe/Discord keys (optional)."; }

echo "[*] Starting HOPEUP stack..."
docker compose up -d

echo
echo "  HOPEUP is starting. Give AI a minute to pull a model on first run:"
echo "    docker compose exec ollama ollama pull ${HOPEUP_MODEL:-llama3.1:8b}"
echo
echo "  ┌────────────────────────────────────────────────┐"
echo "  │  Website (marketing + recon) → http://localhost:8088"
echo "  │  Academy / Bug Hunter        → http://localhost:8090"
echo "  │  AI Studio (chat/voice)      → http://localhost:3000"
echo "  │  VS Code                     → http://localhost:8080"
echo "  └────────────────────────────────────────────────┘"
echo
echo "  Stop:  docker compose down      Logs:  docker compose logs -f"
