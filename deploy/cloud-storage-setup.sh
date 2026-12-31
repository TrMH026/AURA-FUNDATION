#!/usr/bin/env bash
# Creates the private bucket that holds AURA's database and uploads, and lets the Cloud Run service use it.
# Run in Google Cloud Shell:  bash cloud-storage-setup.sh PROJECT_ID REGION SERVICE_NAME
# It does not change or restart the running site.
set -euo pipefail

if [ $# -ne 3 ]; then
  echo "Usage: bash cloud-storage-setup.sh PROJECT_ID REGION SERVICE_NAME" >&2
  echo "Find them with: gcloud run services list --project PROJECT_ID" >&2
  exit 1
fi
PROJECT=$1 REGION=$2 SERVICE=$3
BUCKET="aura-data-$PROJECT"

ACCOUNT=$(gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" \
  --format='value(spec.template.spec.serviceAccountName)')
if [ -z "$ACCOUNT" ]; then
  ACCOUNT="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
fi

if ! gcloud storage buckets describe "gs://$BUCKET" --project "$PROJECT" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://$BUCKET" --project "$PROJECT" --location "$REGION" \
    --uniform-bucket-level-access --public-access-prevention
fi

# Replaced and deleted versions stay recoverable for 7 days, then are removed.
RULES=$(mktemp)
trap 'rm -f "$RULES"' EXIT
echo '{"rule":[{"action":{"type":"Delete"},"condition":{"daysSinceNoncurrentTime":7,"isLive":false}}]}' > "$RULES"
gcloud storage buckets update "gs://$BUCKET" --versioning --lifecycle-file="$RULES"

gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" \
  --member="serviceAccount:$ACCOUNT" --role=roles/storage.objectUser >/dev/null

echo
echo "Ready. Set this on the service, then publish:"
echo "  GCS_BUCKET=$BUCKET"
