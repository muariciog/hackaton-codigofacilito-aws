import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { execSync } from 'child_process';
import { rmSync } from 'fs';

const PORT = 3001;
const BASE = `http://localhost:${PORT}`;
const DB_PATH = '/tmp/opencode/api-test.db';
let server;
let cookies = '';
let db;

function request(path, options = {}) {
  return fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookies,
      ...options.headers,
    },
  });
}

before(async () => {
  // Liberar puerto antes de empezar
  try { execSync(`lsof -ti:${PORT} | xargs kill -9 2>/dev/null || true`); } catch {}
  // DB fuera del workspace y bcrypt rápido: los tests deben durar < 2s
  rmSync(DB_PATH, { force: true });
  process.env.DATABASE_PATH = DB_PATH;
  process.env.BCRYPT_ROUNDS = '4';
  process.env.PORT = String(PORT);
  process.env.JWT_SECRET = 'test-secret';
  db = new Database(DB_PATH);
  const mod = await import('../server.js');
  server = mod.default;
  await new Promise(r => setTimeout(r, 500));
});

after(async () => {
  // fetch (undici) mantiene conexiones keep-alive: cerrarlas o close() nunca resuelve
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  db.close();
});

beforeEach(() => {
  cookies = '';
  db.exec('DELETE FROM scores; DELETE FROM users;');
});

describe('API Tests', () => {
  it('GET /api/health responde ok', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(data, { status: 'ok' });
  });

  it('POST /api/register registra usuario nuevo', async () => {
    const res = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'testuser1_new', password: 'password123' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert(data.id);
    assert.equal(data.username, 'testuser1_new');
    const setCookie = res.headers.get('set-cookie');
    assert(setCookie?.includes('token='));
  });

  it('POST /api/register rechaza usuario duplicado', async () => {
    await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'dupuser', password: 'password123' }),
    });
    const res = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'dupuser', password: 'password123' }),
    });
    assert.equal(res.status, 409);
  });

  it('POST /api/login autentica correctamente', async () => {
    await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'loginuser', password: 'password123' }),
    });
    const res = await request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'loginuser', password: 'password123' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.username, 'loginuser');
    const setCookie = res.headers.get('set-cookie');
    assert(setCookie?.includes('token='));
  });

  it('POST /api/login rechaza contraseña incorrecta', async () => {
    await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'badpass', password: 'password123' }),
    });
    const res = await request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'badpass', password: 'wrong' }),
    });
    assert.equal(res.status, 401);
  });

  it('GET /api/me devuelve usuario autenticado', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'meuser', password: 'password123' }),
    });
    const setCookie = reg.headers.get('set-cookie');
    cookies = setCookie?.split(';')[0] || '';
    const res = await request('/api/me');
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.username, 'meuser');
    assert(data.snake_color);
  });

  it('GET /api/me sin auth devuelve 401', async () => {
    const res = await request('/api/me');
    assert.equal(res.status, 401);
  });

  it('POST /api/scores requiere auth', async () => {
    const res = await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: 5, category: 'aws' }),
    });
    assert.equal(res.status, 401);
  });

  it('POST /api/scores guarda puntaje y aparece en el leaderboard', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'scoreuser', password: 'secreto123' }),
    });
    cookies = reg.headers.get('set-cookie')?.split(';')[0] || '';
    const post = await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: 7, category: 'science' }),
    });
    assert.equal(post.status, 201);

    cookies = '';
    const res = await request('/api/leaderboard');
    assert.equal(res.status, 200);
    const rows = await res.json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].username, 'scoreuser');
    assert.equal(rows[0].score, 7);
    assert.equal(rows[0].category, 'science');
    assert(rows[0].snake_color);
    assert(rows[0].date);
  });

  it('POST /api/scores valida score y categoría', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'invalidscore', password: 'secreto123' }),
    });
    cookies = reg.headers.get('set-cookie')?.split(';')[0] || '';
    const badScore = await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: -1, category: 'aws' }),
    });
    assert.equal(badScore.status, 400);
    const badCategory = await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: 3, category: 'nope' }),
    });
    assert.equal(badCategory.status, 400);
  });

  it('GET /api/leaderboard ordena, filtra y limita a 10', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'manyuser', password: 'secreto123' }),
    });
    cookies = reg.headers.get('set-cookie')?.split(';')[0] || '';
    for (let i = 1; i <= 12; i++) {
      await request('/api/scores', {
        method: 'POST',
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

    const bad = await request('/api/leaderboard?category=nope');
    assert.equal(bad.status, 400);
  });

  it('PATCH /api/me/color requiere auth', async () => {
    const res = await request('/api/me/color', {
      method: 'PATCH',
      body: JSON.stringify({ color: '#112233' }),
    });
    assert.equal(res.status, 401);
  });

  it('PATCH /api/me/color guarda un color válido y lo refleja en /api/me y el leaderboard', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'coloruser', password: '[REDACTED_SECRET]' }),
    });
    cookies = reg.headers.get('set-cookie')?.split(';')[0] || '';

    const patch = await request('/api/me/color', {
      method: 'PATCH',
      body: JSON.stringify({ color: '#ff00aa' }),
    });
    assert.equal(patch.status, 200);
    assert.equal((await patch.json()).snake_color, '#ff00aa');

    const me = await (await request('/api/me')).json();
    assert.equal(me.snake_color, '#ff00aa');

    await request('/api/scores', {
      method: 'POST',
      body: JSON.stringify({ score: 2, category: 'general' }),
    });
    const rows = await (await request('/api/leaderboard')).json();
    assert.equal(rows[0].snake_color, '#ff00aa');
  });

  it('PATCH /api/me/color rechaza formatos inválidos', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'badcolor', password: '[REDACTED_SECRET]' }),
    });
    cookies = reg.headers.get('set-cookie')?.split(';')[0] || '';

    for (const color of ['red', '#12345', '#gggggg', '', undefined]) {
      const res = await request('/api/me/color', {
        method: 'PATCH',
        body: JSON.stringify({ color }),
      });
      assert.equal(res.status, 400, `color inválido aceptado: ${String(color)}`);
    }
  });

  it('POST /api/logout limpia cookie', async () => {
    const reg = await request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ username: 'logoutuser', password: 'password123' }),
    });
    const setCookie = reg.headers.get('set-cookie');
    cookies = setCookie?.split(';')[0] || '';
    const res = await request('/api/logout', { method: 'POST' });
    assert.equal(res.status, 200);
    const setCookie2 = res.headers.get('set-cookie');
    assert(setCookie2?.includes('token=;'));
  });

});
