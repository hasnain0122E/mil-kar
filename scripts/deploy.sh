#!/usr/bin/env bash
# Usage: PROJECT_ID=your-project bash scripts/deploy.sh
# Emergency fallback if Firestore fails: STORE=memory PROJECT_ID=... bash scripts/deploy.sh
set -euo pipefail
: "${PROJECT_ID:?Set PROJECT_ID}"
REGION="${REGION:-asia-south1}"
STORE="${STORE:-firestore}"
GEMINI_MODEL="${GEMINI_MODEL:-gemini-3.8-flash}"

# One warm instance keeps the demo fast, and keeps memory mode consistent.
MAX=3
[ "$STORE" = "memory" ] && MAX=1

gcloud run deploy mil-kar --source . \
  --project "$PROJECT_ID" --region "$REGION" --allow-unauthenticated \
  --memory 1Gi --min-instances 1 --max-instances "$MAX" --timeout 120 \
  --set-env-vars "STORE=${STORE},GEMINI_MODEL=${GEMINI_MODEL}" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest,SESSION_SECRET=SESSION_SECRET:latest,STAFF_PIN=STAFF_PIN:latest"

gcloud run services describe mil-kar --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)'
