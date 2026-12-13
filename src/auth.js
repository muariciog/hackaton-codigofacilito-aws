import crypto from 'crypto';
import { Router } from 'express';

export const SESSION_COOKIE = 'session';
export const STATE_COOKIE = 'oauth_state';
export const VERIFIER_COOKIE = 'oauth_verifier';
export const NONCE_COOKIE = 'oauth_nonce';

const TEMP_COOKIE_MAX_AGE_MS = 10 * 60 * 1000;
const SESSION_MAX_AGE_MS = 60 * 60 * 1000;

const wrap = handler => (req, res, next) => handler(req, res, next).catch(next);

function requestBaseUrl(req) {
  const proto = (req.get('x-forwarded-proto') ?? req.protocol).split(',')[0].trim();
  return `${proto}://${req.get('host')}`;
}

function isSecure(req) {
  return requestBaseUrl(req).startsWith('https://');
}

function tempCookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure(req),
    path: '/auth',
    maxAge: TEMP_COOKIE_MAX_AGE_MS,
  };
}

function sessionCookieOptions(req, exp) {
  const maxAge = exp ? Math.max(0, exp * 1000 - Date.now()) : SESSION_MAX_AGE_MS;
  return { httpOnly: true, sameSite: 'lax', secure: isSecure(req), path: '/', maxAge };
}

function randomToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function codeChallenge(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

// COGNITO_DOMAIN puede venir con o sin esquema según el entorno.
// IDENTITY_PROVIDER es opcional: con email OTP no hay IdP externo; si se
// reactiva Google basta definir la env var, sin tocar código.
export function cognitoConfig(env = process.env) {
  const rawDomain = env.COGNITO_DOMAIN;
  return {
    userPoolId: env.USER_POOL_ID,
    clientId: env.USER_POOL_CLIENT_ID,
    identityProvider: env.IDENTITY_PROVIDER,
    domain: rawDomain
      ? (rawDomain.startsWith('http') ? rawDomain : `https://${rawDomain}`).replace(/\/$/, '')
      : undefined,
  };
}

// Valida iss, aud/client_id, token_use y exp con el JWKS de Cognito.
export async function createCognitoVerifier({ userPoolId, clientId }) {
  if (!userPoolId || !clientId) return null;
  const { CognitoJwtVerifier } = await import('aws-jwt-verify');
  const verifier = CognitoJwtVerifier.create({ userPoolId, tokenUse: 'id', clientId });
  return verifier.verify.bind(verifier);
}

export async function exchangeCode({ config, code, codeVerifier, redirectUri }) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: config.clientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });
  const res = await fetch(`${config.domain}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`token exchange failed: ${res.status}`);
  return res.json();
}

export function createRequireAuth(verifyToken) {
  return async function requireAuth(req, res, next) {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) return res.status(401).json({ error: 'No autenticado' });
    try {
      req.user = await verifyToken(token);
      next();
    } catch {
      res.status(401).json({ error: 'Token inválido' });
    }
  };
}

export function createAuthRoutes({ config, verifyToken, exchangeCode: exchange = exchangeCode }) {
  const router = Router();

  router.get('/auth/login', (req, res) => {
    if (!config.domain || !config.clientId) {
      return res.status(500).json({ error: 'Cognito no configurado' });
    }
    const state = randomToken();
    const verifier = randomToken();
    const nonce = randomToken();
    const cookieOptions = tempCookieOptions(req);
    res.cookie(STATE_COOKIE, state, cookieOptions);
    res.cookie(VERIFIER_COOKIE, verifier, cookieOptions);
    res.cookie(NONCE_COOKIE, nonce, cookieOptions);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: config.clientId,
      redirect_uri: `${requestBaseUrl(req)}/auth/callback`,
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: codeChallenge(verifier),
      code_challenge_method: 'S256',
    });
    if (config.identityProvider) params.set('identity_provider', config.identityProvider);
    res.redirect(`${config.domain}/oauth2/authorize?${params}`);
  });

  router.get('/auth/callback', wrap(async (req, res) => {
    const { code, state } = req.query;
    const stateCookie = req.cookies?.[STATE_COOKIE];
    const verifier = req.cookies?.[VERIFIER_COOKIE];
    const nonce = req.cookies?.[NONCE_COOKIE];
    if (!code || !state || !stateCookie || state !== stateCookie || !verifier || !nonce) {
      return res.status(401).json({ error: 'Callback inválido' });
    }

    let tokens;
    try {
      tokens = await exchange({
        code,
        codeVerifier: verifier,
        redirectUri: `${requestBaseUrl(req)}/auth/callback`,
        config,
      });
    } catch (err) {
      console.error('auth: fallo al canjear el code', err);
      return res.status(401).json({ error: 'No se pudo autenticar' });
    }

    let claims;
    try {
      claims = await verifyToken(tokens.id_token);
    } catch {
      return res.status(401).json({ error: 'Token inválido' });
    }
    if (claims.nonce !== nonce) {
      return res.status(401).json({ error: 'nonce inválido' });
    }

    const clearOptions = { ...tempCookieOptions(req), maxAge: undefined };
    for (const name of [STATE_COOKIE, VERIFIER_COOKIE, NONCE_COOKIE]) {
      res.clearCookie(name, clearOptions);
    }
    res.cookie(SESSION_COOKIE, tokens.id_token, sessionCookieOptions(req, claims.exp));
    res.redirect('/');
  }));

  router.post('/auth/logout', (req, res) => {
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecure(req),
      path: '/',
    });
    res.json({ ok: true });
  });

  return router;
}
