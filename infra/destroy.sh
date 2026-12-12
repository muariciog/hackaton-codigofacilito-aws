#!/usr/bin/env bash
# Hito 5.10: las tablas, el User Pool y el log group son DESTROY, así que esto
# deja la cuenta en cero.
set -euo pipefail
cd "$(dirname "$0")"

npx cdk destroy --force --profile "${AWS_PROFILE:-hackaton}"
