import express from 'express';
import cookieParser from 'cookie-parser';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { CATEGORIES } from '../public/questions.js';
import { createAuthRoutes, createRequireAuth } from './auth.js';

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const DEFAULT_COLOR = '#22c55e';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const VALID_CATEGORIES = new Set(CATEGORIES.map(c => c.id));
const wrap = handler => (req, res, next) => handler(req, res, next).catch(next);

export function createApp({ store, verifyToken, authConfig = {}, exchangeCode } = {}) {
  if (!store) throw new Error('createApp requiere store');
  if (typeof verifyToken !== 'function') throw new Error('createApp requiere verifyToken');

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(PUBLIC_DIR));
  app.use(createAuthRoutes({ config: authConfig, verifyToken, exchangeCode }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  const requireAuth = createRequireAuth(verifyToken);

  // El perfil se crea la primera vez que /api/me ve un JWT válido; `sub` es la clave.
  async function ensureUser(claims) {
    const existing = await store.getUserBySub(claims.sub);
    if (existing) return existing;
    const user = {
      sub: claims.sub,
      email: claims.email ?? '',
      username: claims.name || (claims.email ? claims.email.split('@')[0] : claims.sub),
      snakeColor: DEFAULT_COLOR,
      createdAt: new Date().toISOString(),
    };
    await store.putUser(user);
    return user;
  }

  app.get('/api/me', requireAuth, wrap(async (req, res) => {
    const user = await ensureUser(req.user);
    res.json({ username: user.username, email: user.email, snakeColor: user.snakeColor });
  }));

  app.patch('/api/me/color', requireAuth, wrap(async (req, res) => {
    const { color } = req.body ?? {};
    if (typeof color !== 'string' || !HEX_COLOR.test(color)) {
      return res.status(400).json({ error: 'Color inválido (formato #RRGGBB)' });
    }
    if (!await store.updateColor(req.user.sub, color)) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ snakeColor: color });
  }));

  app.post('/api/scores', requireAuth, wrap(async (req, res) => {
    const { score, category = 'general' } = req.body ?? {};
    if (!Number.isInteger(score) || score < 0) {
      return res.status(400).json({ error: 'Puntaje inválido' });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Categoría inválida' });
    }
    const user = await store.getUserBySub(req.user.sub);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.status(201).json(await store.addScore({
      score,
      category,
      username: user.username,
      snakeColor: user.snakeColor,
    }));
  }));

  app.get('/api/leaderboard', wrap(async (req, res) => {
    const { category = 'all' } = req.query;
    if (category !== 'all' && !VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Categoría inválida' });
    }
    res.json(await store.topScores(category, 10));
  }));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  });

  return app;
}
