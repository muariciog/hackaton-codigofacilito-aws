#!/usr/bin/env bash
# Hito 5.9: la Function URL se conoce recién al desplegar y Cognito no acepta
# wildcards, así que el callback de producción se agrega después. El app client
# de CDK nace solo con el callback de localhost porque Cognito rechaza nombrar
# un IdP (Google) que todavía no existe.
#
# `update-user-pool-client` reemplaza listas completas: se lee la config actual,
# se le suma el callback nuevo y, si el IdP Google ya existe, se registra Google.
set -euo pipefail

PROFILE=${AWS_PROFILE:-hackaton}
REGION=${AWS_REGION:-us-east-2}
STACK=${STACK_NAME:-SnakeStack}

output() {
  aws cloudformation describe-stacks --stack-name "$STACK" --profile "$PROFILE" --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

POOL_ID=$(output UserPoolId)
CLIENT_ID=$(output UserPoolClientId)
FUNCTION_URL=$(output FunctionUrl)

if [ -z "$POOL_ID" ] || [ -z "$CLIENT_ID" ] || [ -z "$FUNCTION_URL" ]; then
  echo "Faltan outputs de $STACK (UserPoolId/UserPoolClientId/FunctionUrl)." >&2
  exit 1
fi

CURRENT=$(aws cognito-idp describe-user-pool-client --user-pool-id "$POOL_ID" --client-id "$CLIENT_ID" \
  --profile "$PROFILE" --region "$REGION" --output json)

PROVIDERS=$(aws cognito-idp list-identity-providers --user-pool-id "$POOL_ID" \
  --profile "$PROFILE" --region "$REGION" --query 'Providers[].ProviderName' --output json)

umask 077
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

jq --arg cb "${FUNCTION_URL%/}/auth/callback" --argjson providers "$PROVIDERS" '
  .UserPoolClient as $c |
  {
    UserPoolId: $c.UserPoolId,
    ClientId: $c.ClientId,
    ClientName: $c.ClientName,
    ExplicitAuthFlows: $c.ExplicitAuthFlows,
    SupportedIdentityProviders:
      (if ($providers | index("Google")) then ["Google"] else $c.SupportedIdentityProviders end),
    CallbackURLs: ([$c.CallbackURLs[]?, $cb] | unique),
    LogoutURLs: $c.LogoutURLs,
    AllowedOAuthFlows: $c.AllowedOAuthFlows,
    AllowedOAuthFlowsUserPoolClient: $c.AllowedOAuthFlowsUserPoolClient,
    AllowedOAuthScopes: $c.AllowedOAuthScopes,
    EnableTokenRevocation: $c.EnableTokenRevocation,
    RefreshTokenRotation: $c.RefreshTokenRotation,
    TokenValidityUnits: $c.TokenValidityUnits,
    AuthSessionValidity: $c.AuthSessionValidity
  } | with_entries(select(.value != null))
' <<<"$CURRENT" > "$TMP"

aws cognito-idp update-user-pool-client --cli-input-json "file://$TMP" \
  --profile "$PROFILE" --region "$REGION" --query 'UserPoolClient.CallbackURLs' --output json
