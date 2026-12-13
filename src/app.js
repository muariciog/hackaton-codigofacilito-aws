import express from 'express';
import cookieParser from 'cookie-parser';
import { existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { QUESTIONS } from '../public/questions.js';
import { THEME_IDS, THEME_UNLOCKS } from '../public/themes.js';
import { createAuthRoutes, createRequireAuth } from './auth.js';

// Local: src/../public. En la Lambda todo queda bundleado en index.mjs en la
// raíz del paquete y public/ se copia a <root>/public (ver bundling en CDK).
const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = [join(HERE, 'public'), join(HERE, '..', 'public')].find(existsSync);
const DEFAULT_COLOR = '#22c55e';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
// 3-20 caracteres: letras/dígitos unicode + espacio, punto, guion y underscore.
const USERNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{2,19}$/u;
// Categorías válidas derivadas del banco (fuente única de verdad) + 'custom'
// para las preguntas dinámicas generadas con IA (Bedrock).
const VALID_CATEGORIES = new Set([...Object.keys(QUESTIONS), 'custom']);
// Anti prompt-injection: el tema solo admite letras/números unicode y
// puntuación básica — sin comillas, backslashes ni delimitadores que puedan
// romper la plantilla del prompt.
const TOPIC_RE = /^[\p{L}\p{N} ,.¿?¡!():;&\-–—]+$/u;
const GENERATE_LIMIT = 5;            // generaciones por usuario…
const GENERATE_WINDOW_MS = 60_000;   // …por minuto (ventana deslizante)
const wrap = handler => (req, res, next) => handler(req, res, next).catch(next);

export function createApp({ store, verifyToken, authConfig = {}, exchangeCode, generateQuestions } = {}) {
  if (!store) throw new Error('createApp requiere store');
  if (typeof verifyToken !== 'function') throw new Error('createApp requiere verifyToken');

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(PUBLIC_DIR));
  app.use(createAuthRoutes({ config: authConfig, verifyToken, exchangeCode }));

  // Mitigación CSRF parcial: un POST cross-site desde un navegador siempre
  // lleva Origin; si viene y no coincide con el host se rechaza. Los clientes
  // no-browser (curl, tests) pueden omitir Origin — se permite.
  app.use('/api', (req, res, next) => {
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (!origin) return next();
    try {
      if (new URL(origin).host === req.headers.host) return next();
    } catch { /* origin malformado */ }
    res.status(403).json({ error: 'Origen no permitido' });
  });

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
      theme: 'default',
      unlockedThemes: [],
      createdAt: new Date().toISOString(),
    };
    await store.putUser(user);
    return user;
  }

  app.get('/api/me', requireAuth, wrap(async (req, res) => {
    const user = await ensureUser(req.user);
    res.json({
      username: user.username, email: user.email, snakeColor: user.snakeColor,
      theme: user.theme ?? 'default', unlockedThemes: user.unlockedThemes ?? [],
    });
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

  app.patch('/api/me/username', requireAuth, wrap(async (req, res) => {
    const { username } = req.body ?? {};
    const name = typeof username === 'string' ? username.trim() : '';
    if (!USERNAME_RE.test(name)) {
      return res.status(400).json({ error: 'Nombre inválido (3-20 caracteres: letras, números, espacios, . _ -)' });
    }
    if (!await store.updateUsername(req.user.sub, name)) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ username: name });
  }));

  // Solo permite elegir temas ya desbloqueados ('default' siempre disponible).
  app.patch('/api/me/theme', requireAuth, wrap(async (req, res) => {
    const { theme } = req.body ?? {};
    if (typeof theme !== 'string' || !THEME_IDS.includes(theme)) {
      return res.status(400).json({ error: 'Tema inválido' });
    }
    const user = await store.getUserBySub(req.user.sub);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (theme !== 'default' && !(user.unlockedThemes ?? []).includes(theme)) {
      return res.status(403).json({ error: `Tema bloqueado: se desbloquea con ${THEME_UNLOCKS[theme]} pts en una partida` });
    }
    if (!await store.updateTheme(req.user.sub, theme)) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ theme });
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
    const saved = await store.addScore({
      score,
      category,
      username: user.username,
      snakeColor: user.snakeColor,
    });
    // Desbloqueo de temas por puntaje: se mergea en el perfil y se devuelve
    // para que el frontend muestre el toast de logro.
    const owned = new Set(user.unlockedThemes ?? []);
    const newlyUnlocked = Object.keys(THEME_UNLOCKS)
      .filter(t => !owned.has(t) && score >= THEME_UNLOCKS[t]);
    let unlockedThemes = [...owned];
    if (newlyUnlocked.length) {
      unlockedThemes = [...owned, ...newlyUnlocked];
      await store.setUnlockedThemes(req.user.sub, unlockedThemes);
    }
    res.status(201).json({ ...saved, unlockedThemes, newlyUnlocked });
  }));

  // Rate limit en memoria para la generación con IA: ventana deslizante por sub.
  const generateUsage = new Map();
  function rateLimited(sub) {
    const now = Date.now();
    if (generateUsage.size > 1000) {
      for (const [key, ts] of generateUsage) {
        if (ts.every(t => now - t >= GENERATE_WINDOW_MS)) generateUsage.delete(key);
      }
    }
    const hits = (generateUsage.get(sub) ?? []).filter(t => now - t < GENERATE_WINDOW_MS);
    generateUsage.set(sub, hits);
    if (hits.length >= GENERATE_LIMIT) return true;
    hits.push(now);
    return false;
  }

  // Genera preguntas con IA (Bedrock) para un tema libre del usuario.
  app.post('/api/questions/generate', requireAuth, wrap(async (req, res) => {
    if (typeof generateQuestions !== 'function') {
      return res.status(503).json({ error: 'Generación de preguntas no disponible' });
    }
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    if (topic.length < 3 || topic.length > 60 || !TOPIC_RE.test(topic)) {
      return res.status(400).json({ error: 'Tema inválido (3-60 caracteres: letras, números y puntuación básica)' });
    }
    if (rateLimited(req.user.sub)) {
      return res.status(429).json({ error: 'Límite de generaciones alcanzado; intenta de nuevo en un minuto' });
    }
    try {
      const questions = await generateQuestions(topic);
      const total = questions.easy.length + questions.medium.length + questions.hard.length;
      if (total < 6) {
        return res.status(502).json({ error: 'La IA generó muy pocas preguntas válidas; intenta con otro tema' });
      }
      res.json({ topic, questions });
    } catch (err) {
      console.error('Error generando preguntas con Bedrock:', err.message);
      res.status(502).json({ error: 'No se pudieron generar preguntas con IA' });
    }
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
