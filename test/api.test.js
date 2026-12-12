import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memory.js';
import { SESSION_COOKIE } from '../src/auth.js';

let server;
let base;
let store;
let exchanges;
let exchangeImpl = async () => ({ id_token: 'test-token:bob:n1' });

const AUTH_CONFIG = {
  userPoolId: 'us-east-2_testpool',
  clientId: 'test-client',
  domain: 'https://auth.example.com',
};

function startApp({ exchangeCode } = {}) {
  store = createMemoryStore();
  exchanges = [];
  const app = createApp({
    store,
    verifyToken: async token => {
      const [prefix, sub, nonce] = token.split(':');
      if (prefix !== 'test-token' || !sub) throw new Error('token inválido');
      return { sub, email: `${sub}@example.com`, name: `User ${sub}`, nonce };
    },
    authConfig: AUTH_CONFIG,
    exchangeCode: exchangeCode ?? (async args => {
      exchanges.push(args);
      return exchangeImpl(args);
    }),
  });
  server = app.listen(0);
  return new Promise((resolve, reject) => {
    server.once('listening', () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
    server.once('error', reject);
  });
}

function setCookies(res) {
  return res.headers.getSetCookie?.() ?? [res.headers.get('set-cookie')].filter(Boolean);
}

function cookieValue(setCookie, name) {
  const line = setCookie.find(c => c.startsWith(`${name}=`));
  return line?.split(';')[0].slice(name.length + 1);
}

function request(path, { cookies = '', ...options } = {}) {
  return fetch(`${base}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookies,
      ...options.headers,
    },
  });
}

const session = sub => `${SESSION_COOKIE}=test-token:${sub}`;

describe('API Hito 1', () => {
  beforeEach(() => {
    exchangeImpl = async () => ({ id_token: 'test-token:bob:n1' });
    return startApp();
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });

  it('GET /api/health responde ok sin autenticación', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  });

  it('GET /api/me sin sesión devuelve 401', async () => {
    assert.equal((await request('/api/me')).status, 401);
  });

  it('GET /api/me con token inválido devuelve 401', async () => {
    assert.equal((await request('/api/me', { cookies: `${SESSION_COOKIE}=basura` })).status, 401);
  });

  it('GET /api/me crea el perfil la primera vez y devuelve sus datos', async () => {
    const res = await request('/api/me', { cookies: session('uid1') });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      username: 'User uid1',
      email: 'uid1@example.com',
      snakeColor: '#22c55e',
    });
    assert.equal((await store.getUserBySub('uid1')).username, 'User uid1');
  });

  it('GET /auth/login redirige a Cognito con state, nonce y PKCE', async () => {
    const res = await request('/auth/login', { redirect: 'manual' });
    assert.equal(res.status, 302);
    const location = res.headers.get('location');
    const url = new URL(location);
    assert.equal(`${url.origin}${url.pathname}`, 'https://auth.example.com/oauth2/authorize');
    assert.equal(url.searchParams.get('identity_provider'), 'Google');
    assert.equal(url.searchParams.get('response_type'), 'code');
    assert.equal(url.searchParams.get('client_id'), 'test-client');
    assert.equal(url.searchParams.get('redirect_uri'), `${base}/auth/callback`);
    assert.equal(url.searchParams.get('scope'), 'openid email profile');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');

    const cookies = setCookies(res);
    const state = cookieValue(cookies, 'oauth_state');
    const verifier = cookieValue(cookies, 'oauth_verifier');
    const nonce = cookieValue(cookies, 'oauth_nonce');
    assert(state);
    assert.equal(url.searchParams.get('state'), state);
    assert.equal(url.searchParams.get('nonce'), nonce);
    assert.equal(
      url.searchParams.get('code_challenge'),
      crypto.createHash('sha256').update(verifier).digest('base64url'),
    );
    for (const line of cookies) assert.match(line, /HttpOnly/);
  });

  it('GET /auth/callback rechaza un state que no coincide', async () => {
    const res = await request('/auth/callback?code=abc&state=otro', {
      cookies: 'oauth_state=esperado; oauth_verifier=v1; oauth_nonce=n1',
    });
    assert.equal(res.status, 401);
    assert.equal(exchanges.length, 0);
  });

  it('GET /auth/callback canjea el code, valida el nonce y setea la sesión', async () => {
    const res = await request('/auth/callback?code=abc&state=st1', {
      redirect: 'manual',
      cookies: 'oauth_state=st1; oauth_verifier=v1; oauth_nonce=n1',
    });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), '/');
    const cookies = setCookies(res);
    const token = decodeURIComponent(cookieValue(cookies, SESSION_COOKIE));
    assert.equal(token, 'test-token:bob:n1');
    assert.match(cookies.find(c => c.startsWith(`${SESSION_COOKIE}=`)), /HttpOnly/);

    assert.deepEqual(exchanges[0], {
      code: 'abc',
      codeVerifier: 'v1',
      redirectUri: `${base}/auth/callback`,
      config: AUTH_CONFIG,
    });

    const me = await request('/api/me', { cookies: `${SESSION_COOKIE}=${encodeURIComponent(token)}` });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).username, 'User bob');
  });

  it('GET /auth/callback devuelve 401 si el canje del code falla', async (t) => {
    t.mock.method(console, 'error', () => {});
    exchangeImpl = async () => { throw new Error('boom'); };
    const res = await request('/auth/callback?code=abc&state=st1', {
      redirect: 'manual',
      cookies: 'oauth_state=st1; oauth_verifier=v1; oauth_nonce=n1',
    });
    assert.equal(res.status, 401);
  });

  it('GET /auth/callback rechaza un id_token con nonce distinto', async () => {
    exchangeImpl = async () => ({ id_token: 'test-token:bob:otro' });
    const res = await request('/auth/callback?code=abc&state=st1', {
      cookies: 'oauth_state=st1; oauth_verifier=v1; oauth_nonce=n1',
    });
    assert.equal(res.status, 401);
  });

  it('POST /auth/logout limpia la cookie de sesión', async () => {
    const res = await request('/auth/logout', { method: 'POST', cookies: session('uid1') });
    assert.equal(res.status, 200);
    const line = setCookies(res).find(c => c.startsWith(`${SESSION_COOKIE}=`));
    assert.match(line, new RegExp(`^${SESSION_COOKIE}=;`));
  });

  it('POST /api/scores requiere autenticación', async () => {
    const res = await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: 5, category: 'aws' }),
    });
    assert.equal(res.status, 401);
  });

  it('POST /api/scores guarda el puntaje y aparece en el leaderboard', async () => {
    await request('/api/me', { cookies: session('scoreuser') });
    const post = await request('/api/scores', {
      method: 'POST',
      cookies: session('scoreuser'),
      body: JSON.stringify({ score: 7, category: 'science' }),
    });
    assert.equal(post.status, 201);
    assert.deepEqual(await post.json(), { score: 7, category: 'science' });

    const rows = await (await request('/api/leaderboard')).json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].username, 'User scoreuser');
    assert.equal(rows[0].score, 7);
    assert.equal(rows[0].category, 'science');
    assert.equal(rows[0].snakeColor, '#22c55e');
    assert(rows[0].date);
  });

  it('POST /api/scores valida score y categoría', async () => {
    await request('/api/me', { cookies: session('invalidscore') });
    for (const body of [
      { score: -1, category: 'aws' },
      { score: 1.5, category: 'aws' },
      { score: '3', category: 'aws' },
      { score: 3, category: 'nope' },
    ]) {
      const res = await request('/api/scores', {
        method: 'POST',
        cookies: session('invalidscore'),
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  it('GET /api/leaderboard ordena, filtra y limita a 10', async () => {
    await request('/api/me', { cookies: session('manyuser') });
    for (let i = 1; i <= 12; i++) {
      await request('/api/scores', {
        method: 'POST',
        cookies: session('manyuser'),
        body: JSON.stringify({ score: i, category: i % 2 ? 'aws' : 'general' }),
      });
    }

    const top = await (await request('/api/leaderboard?category=all')).json();
    assert.equal(top.length, 10);
    assert.equal(top[0].score, 12);
    assert.equal(top[9].score, 3);

    const aws = await (await request('/api/leaderboard?category=aws')).json();
    assert.equal(aws.length, 6);
    assert(aws.every(r => r.category === 'aws'));

    assert.equal((await request('/api/leaderboard?category=nope')).status, 400);
  });

  it('PATCH /api/me/color requiere autenticación', async () => {
    const res = await request('/api/me/color', {
      method: 'PATCH',
      body: JSON.stringify({ color: '#112233' }),
    });
    assert.equal(res.status, 401);
  });

  it('PATCH /api/me/color guarda el color y lo refleja en /api/me y el leaderboard', async () => {
    await request('/api/me', { cookies: session('coloruser') });
    const patch = await request('/api/me/color', {
      method: 'PATCH',
      cookies: session('coloruser'),
      body: JSON.stringify({ color: '#ff00aa' }),
    });
    assert.equal(patch.status, 200);
    assert.deepEqual(await patch.json(), { snakeColor: '#ff00aa' });

    const me = await (await request('/api/me', { cookies: session('coloruser') })).json();
    assert.equal(me.snakeColor, '#ff00aa');

    await request('/api/scores', {
      method: 'POST',
      cookies: session('coloruser'),
      body: JSON.stringify({ score: 2, category: 'general' }),
    });
    const rows = await (await request('/api/leaderboard')).json();
    assert.equal(rows[0].snakeColor, '#ff00aa');
  });

  it('PATCH /api/me/color rechaza formatos inválidos', async () => {
    await request('/api/me', { cookies: session('badcolor') });
    for (const color of ['red', '#12345', '#gggggg', '', undefined]) {
      const res = await request('/api/me/color', {
        method: 'PATCH',
        cookies: session('badcolor'),
        body: JSON.stringify({ color }),
      });
      assert.equal(res.status, 400, `color inválido aceptado: ${String(color)}`);
    }
  });

  it('PATCH /api/me/color devuelve 404 si el perfil no existe', async () => {
    const res = await request('/api/me/color', {
      method: 'PATCH',
      cookies: session('noprofile'),
      body: JSON.stringify({ color: '#ff00aa' }),
    });
    assert.equal(res.status, 404);
  });
});
