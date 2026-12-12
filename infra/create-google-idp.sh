#!/usr/bin/env bash
# Hito 5.7: crea el IdP de Google fuera de CDK. El secreto vive en SSM
# (SecureString) y en Cognito, nunca en el template ni en el repo.
#
# Requisito: el parámetro SSM contiene {"clientId":"...","clientSecret":"..."}
# (se carga en el Hito 6.2 desde Google Cloud Console).
set -euo pipefail

PROFILE=${AWS_PROFILE:-hackaton}
REGION=${AWS_REGION:-us-east-2}
STACK=${STACK_NAME:-SnakeStack}
SSM_PARAM=${GOOGLE_SSM_PARAM:-/snake-hackathon/google-oauth}

POOL_ID=$(aws cloudformation describe-stacks --stack-name "$STACK" --profile "$PROFILE" --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text)
if [ -z "$POOL_ID" ] || [ "$POOL_ID" = "None" ]; then
  echo "No hay UserPoolId en $STACK: corré infra/deploy.sh primero." >&2
  exit 1
fi

DETAILS=$(aws ssm get-parameter --name "$SSM_PARAM" --with-decryption \
  --profile "$PROFILE" --region "$REGION" --query Parameter.Value --output text)

if ! jq -e '.clientId and .clientSecret' >/dev/null 2>&1 <<<"$DETAILS"; then
  echo "$SSM_PARAM no contiene clientId/clientSecret (Hito 6.2)." >&2
  exit 1
fi

umask 077
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
jq '{client_id: .clientId, client_secret: .clientSecret, authorize_scopes: "openid email profile"}' \
  <<<"$DETAILS" > "$TMP"

if aws cognito-idp describe-identity-provider --user-pool-id "$POOL_ID" --provider-name Google \
     --profile "$PROFILE" --region "$REGION" >/dev/null 2>&1; then
  ACTION=update-identity-provider
else
  ACTION=create-identity-provider
fi

aws cognito-idp "$ACTION" --user-pool-id "$POOL_ID" --provider-name Google --provider-type Google \
  --provider-details "file://$TMP" --attribute-mapping email=email,name=name \
  --profile "$PROFILE" --region "$REGION" --query 'IdentityProvider.ProviderName' --output text

# El app client necesita volver a registrar Google (update es full-replace).
bash "$(dirname "$0")/set-callback.sh"
