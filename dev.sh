#!/bin/sh
# Local test server. Keys come from their own files and are never written here. KEYS=dir ./dev.sh [port]
cd "$(dirname "$0")"
export CLOUDFLARE_INCLUDE_PROCESS_ENV=true OPENAI_API_KEY="$(cat "$KEYS/OPENAI_API_KEY")" ANTHROPIC_API_KEY="$(cat "$KEYS/ANTHROPIC_API_KEY")" TWILIO_AUTH_TOKEN="${TWILIO_TEST_TOKEN:-}"
exec npx wrangler dev --port "${1:-8799}" --log-level warn
