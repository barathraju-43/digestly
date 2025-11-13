#!/usr/bin/env bash

set -euo pipefail

ENDPOINT="${1:-http://localhost:3000/api/ingest-email}"
USER_ID="${2:-demo-user}"
URL="${3:-https://example.com/article}"
DOMAIN="${FORWARDING_DOMAIN:-digest.yourdomain.com}"

printf 'Posting simulated Resend payload to %s for user %s@%s\n' "$ENDPOINT" "$USER_ID" "$DOMAIN"

cat <<JSON | curl -s -o /dev/null -w "HTTP %{http_code}\n" -X POST \
  -H "Content-Type: application/json" \
  -d @- "$ENDPOINT"
{
  "to": "${USER_ID}@${DOMAIN}",
  "from": "tester@example.com",
  "subject": "Test Content",
  "text": "Hey, check this out ${URL}"
}
JSON
