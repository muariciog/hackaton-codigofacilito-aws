#!/usr/bin/env bash
# Hito 5.9: deploy del stack + registro del callback de producción.
set -euo pipefail
cd "$(dirname "$0")"

npx cdk deploy --require-approval never --profile "${AWS_PROFILE:-hackaton}"
bash ./set-callback.sh
