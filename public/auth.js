import { THEME_DEFS } from './themes.js';

const authOverlay = document.getElementById('authOverlay');
const authError = document.getElementById('authError');
const loginBtn = document.getElementById('loginBtn');
const userBar = document.getElementById('userBar');
const userName = document.getElementById('userName');
const snakeColorInput = document.getElementById('snakeColor');
const userNameInput = document.getElementById('userNameInput');
const logoutBtn = document.getElementById('logoutBtn');
const themePickerEl = document.getElementById('themePicker');

let currentUser = null;

export function getCurrentUser() {
  return currentUser;
}

export function isAuthenticated() {
  return currentUser !== null;
}

export function showAuthOverlay(message = '') {
  authError.textContent = message;
  authOverlay.hidden = false;
  loginBtn.focus();
}

export function hideAuthOverlay() {
  authOverlay.hidden = true;
  authError.textContent = '';
}

// El login es un redirect a /auth/login (Cognito, email OTP): no viajan credenciales.
export async function getMe() {
  const res = await fetch('/api/me');
  if (res.status === 401) return null;
  if (!res.ok) throw new Error('No se pudo verificar la sesión');
  return res.json();
}

export async function logout() {
  await fetch('/auth/logout', { method: 'POST' });
  currentUser = null;
}

async function saveSnakeColor(color) {
  const res = await fetch('/api/me/color', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ color }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo guardar el color');
  currentUser = { ...currentUser, snakeColor: data.snakeColor };
  return data.snakeColor;
}

async function saveUsername(name) {
  const res = await fetch('/api/me/username', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: name }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo guardar el nombre');
  currentUser = { ...currentUser, username: data.username };
  userName.textContent = data.username;
  return data.username;
}

function beginUsernameEdit() {
  if (!currentUser) return;
  userNameInput.value = currentUser.username;
  userName.hidden = true;
  userNameInput.hidden = false;
  userNameInput.focus();
  userNameInput.select();
}

function endUsernameEdit(commit) {
  if (userNameInput.hidden) return;
  const name = userNameInput.value.trim();
  userNameInput.hidden = true;
  userName.hidden = false;
  if (!commit || !name || name === currentUser?.username) return;
  userName.textContent = name;
  saveUsername(name).catch(err => {
    console.error(err);
    userName.textContent = currentUser?.username ?? '';
  });
}

// ===== Temas desbloqueables =====

// Aplica el tema visual a :root[data-theme] y avisa al canvas del acento.
function applyTheme(id) {
  document.documentElement.dataset.theme = id;
  document.dispatchEvent(new CustomEvent('theme-change', { detail: { id } }));
}

// Actualiza los temas desbloqueados del usuario (viene de POST /api/scores)
// y redibuja el picker.
export function setUnlockedThemes(list) {
  currentUser = { ...currentUser, unlockedThemes: list ?? [] };
  renderThemePicker();
}

function renderThemePicker() {
  if (!themePickerEl) return;
  const owned = new Set(currentUser?.unlockedThemes ?? []);
  const dots = THEME_DEFS.map(t => {
    const unlocked = t.id === 'default' || owned.has(t.id);
    const selected = (currentUser?.theme ?? 'default') === t.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `theme-dot${unlocked ? '' : ' locked'}${selected ? ' selected' : ''}`;
    btn.style.background = `linear-gradient(135deg, ${t.swatch}, ${t.accent})`;
    btn.disabled = !unlocked;
    btn.title = unlocked ? `${t.icon} Tema ${t.name}` : `🔒 ${t.name} — se desbloquea con ${t.unlockScore} pts`;
    btn.setAttribute('aria-label', btn.title);
    btn.addEventListener('click', () => saveTheme(t.id));
    return btn;
  });
  themePickerEl.replaceChildren(...dots);
}

async function saveTheme(id) {
  const prev = currentUser?.theme ?? 'default';
  currentUser = { ...currentUser, theme: id };
  applyTheme(id);
  renderThemePicker();
  try {
    const res = await fetch('/api/me/theme', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'No se pudo guardar el tema');
  } catch (err) {
    console.error(err);
    currentUser = { ...currentUser, theme: prev };
    applyTheme(prev);
    renderThemePicker();
  }
}

function applyUser(user) {
  currentUser = user;
  userName.textContent = user.username;
  if (user.snakeColor) snakeColorInput.value = user.snakeColor;
  applyTheme(user.theme || 'default');
  renderThemePicker();
  userBar.hidden = false;
  hideAuthOverlay();
}

export async function initAuth() {
  if (!authOverlay) return null;

  snakeColorInput.addEventListener('change', async () => {
    try {
      const color = await saveSnakeColor(snakeColorInput.value);
      document.dispatchEvent(new CustomEvent('snake-color-change', { detail: { color } }));
    } catch (err) {
      console.error(err);
      snakeColorInput.value = currentUser?.snakeColor || '#22c55e';
    }
  });
  userName.addEventListener('click', beginUsernameEdit);
  userNameInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); endUsernameEdit(true); }
    else if (e.key === 'Escape') endUsernameEdit(false);
  });
  userNameInput.addEventListener('blur', () => endUsernameEdit(true));
  logoutBtn.addEventListener('click', async () => {
    await logout();
    location.reload();
  });

  try {
    const user = await getMe();
    if (user) applyUser(user);
    else showAuthOverlay();
  } catch {
    showAuthOverlay('No se pudo verificar la sesión. Intenta de nuevo.');
  }
  return currentUser;
}
