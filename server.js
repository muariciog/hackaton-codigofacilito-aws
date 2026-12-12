import express from 'express';
import cookieParser from 'cookie-parser';
import db from './db.js';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { CATEGORIES } from './public/questions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// JWT_SECRET: en producción (AWS/Hito 6) DEBE venir por variable de entorno.
// El default 'dev-secret-change-in-production' SOLO es válido para desarrollo local.
// Si en producción no se define, la app fallará al arrancar (ver bloque abajo).
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: JWT_SECRET no definido en producción. Define la variable de entorno.');
    process.exit(1);
  }
  console.warn('WARN: JWT_SECRET usando default inseguro (solo desarrollo). Define JWT_SECRET en producción.');
}

const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS || 10);

app.use(express.json());
app.use(cookieParser());
app.use(express.static(join(__dirname, 'public')));

// Middleware de autenticación
function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token inválido' });
  }
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Registro
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
    }
    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ error: 'Usuario debe tener 3-30 caracteres' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Contraseña debe tener al menos 6 caracteres' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return res.status(409).json({ error: 'Usuario ya existe' });
    }

    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const result = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, password_hash);

    const token = jwt.sign({ id: result.lastInsertRowid, username }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ id: result.lastInsertRowid, username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error interno' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ id: user.id, username: user.username, snake_color: user.snake_color });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error interno' });
  }
});

// Obtener usuario actual
app.get('/api/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, username, snake_color FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  res.json(user);
});

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// Actualizar color de la serpiente del usuario
app.patch('/api/me/color', requireAuth, (req, res) => {
  const { color } = req.body ?? {};
  if (typeof color !== 'string' || !HEX_COLOR.test(color)) {
    return res.status(400).json({ error: 'Color inválido (formato #RRGGBB)' });
  }
  const result = db.prepare('UPDATE users SET snake_color = ? WHERE id = ?').run(color, req.user.id);
  if (!result.changes) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }
  res.json({ snake_color: color });
});

const VALID_CATEGORIES = new Set(CATEGORIES.map(c => c.id));

// Guardar puntaje de una partida
app.post('/api/scores', requireAuth, (req, res) => {
  try {
    const { score, category = 'general' } = req.body ?? {};
    if (!Number.isInteger(score) || score < 0) {
      return res.status(400).json({ error: 'Puntaje inválido' });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Categoría inválida' });
    }
    const result = db.prepare('INSERT INTO scores (user_id, score, category) VALUES (?, ?, ?)').run(req.user.id, score, category);
    res.status(201).json({ id: result.lastInsertRowid, score, category });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error interno' });
  }
});

// Top 10 global, filtrable por categoría
app.get('/api/leaderboard', (req, res) => {
  const { category = 'all' } = req.query;
  if (category !== 'all' && !VALID_CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Categoría inválida' });
  }
  const rows = db.prepare(`
    SELECT u.username, s.score, s.category, u.snake_color, s.created_at AS date
    FROM scores s
    JOIN users u ON u.id = s.user_id
    ${category === 'all' ? '' : 'WHERE s.category = ?'}
    ORDER BY s.score DESC, s.created_at ASC, s.id ASC
    LIMIT 10
  `).all(...(category === 'all' ? [] : [category]));
  res.json(rows);
});

// Logout
app.post('/api/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default server;