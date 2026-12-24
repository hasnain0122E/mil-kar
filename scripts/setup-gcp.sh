#!/usr/bin/env bash
# Run ONCE. Usage: PROJECT_ID=your-project bash scripts/setup-gcp.sh
# Needs: gcloud auth login, billing enabled, .env.local filled in.
set -euo pipefail
: "${PROJECT_ID:?Set PROJECT_ID}"
REGION="${REGION:-asia-south1}"
[ -f .env.local ] || { echo "Create .env.local first (copy .env.example)"; exit 1; }

value() { grep -E "^$1=" .env.local | head -1 | cut -d= -f2- | tr -d '\r\n' | sed -e 's/^"//' -e 's/"$//'; }
for name in GEMINI_API_KEY SESSION_SECRET STAFF_PIN; do
  v="$(value "$name" || true)"
  case "$v" in ""|change-me*) echo "$name is not set in .env.local"; exit 1;; esac
done

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com firestore.googleapis.com secretmanager.googleapis.com

NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
SA="${NUMBER}-compute@developer.gserviceaccount.com"
for role in roles/run.builder roles/datastore.user roles/secretmanager.secretAccessor; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${SA}" --role="$role" --condition=None --quiet >/dev/null
  echo "Granted $role"
done

if ! gcloud firestore databases describe --database='(default)' >/dev/null 2>&1; then
  gcloud firestore databases create --location="$REGION" --type=firestore-native
fi

for name in GEMINI_API_KEY SESSION_SECRET STAFF_PIN; do
  gcloud secrets describe "$name" >/dev/null 2>&1 ||
    gcloud secrets create "$name" --replication-policy=automatic
  value "$name" | tr -d '\n' | gcloud secrets versions add "$name" --data-file=-
done
echo "Setup finished. Wait about two minutes for permissions, then run scripts/deploy.sh"
