const authOverlay = document.getElementById('authOverlay');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const authTabLogin = document.getElementById('authTabLogin');
const authTabRegister = document.getElementById('authTabRegister');
const authUsername = document.getElementById('authUsername');
const authPassword = document.getElementById('authPassword');
const authError = document.getElementById('authError');
const authSubmit = document.getElementById('authSubmit');
const userBar = document.getElementById('userBar');
const userName = document.getElementById('userName');
const snakeColorInput = document.getElementById('snakeColor');
const logoutBtn = document.getElementById('logoutBtn');

let currentUser = null;
let mode = 'login';

export function getCurrentUser() {
  return currentUser;
}

export function isAuthenticated() {
  return currentUser !== null;
}

export function showAuthOverlay(message = '') {
  authError.textContent = message;
  authOverlay.hidden = false;
  authUsername.focus();
}

export function hideAuthOverlay() {
  authOverlay.hidden = true;
  authError.textContent = '';
}

async function postJson(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Error de conexión');
  return data;
}

export async function fetchMe() {
  const res = await fetch('/api/me');
  if (res.status === 401) return null;
  if (!res.ok) throw new Error('No se pudo verificar la sesión');
  return res.json();
}

export function login(username, password) {
  return postJson('/api/login', { username, password });
}

export function register(username, password) {
  return postJson('/api/register', { username, password });
}

export async function logout() {
  await fetch('/api/logout', { method: 'POST' });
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
  currentUser = { ...currentUser, snake_color: data.snake_color };
  return data.snake_color;
}

function applyUser(user) {
  currentUser = user;
  userName.textContent = user.username;
  if (user.snake_color) snakeColorInput.value = user.snake_color;
  userBar.hidden = false;
  hideAuthOverlay();
}

function setMode(next) {
  mode = next;
  const isLogin = mode === 'login';
  authTitle.textContent = isLogin ? 'Inicia sesión para jugar' : 'Crea tu cuenta';
  authSubmit.textContent = isLogin ? 'Entrar' : 'Crear cuenta';
  authPassword.autocomplete = isLogin ? 'current-password' : 'new-password';
  authTabLogin.classList.toggle('active', isLogin);
  authTabRegister.classList.toggle('active', !isLogin);
  authTabLogin.setAttribute('aria-selected', String(isLogin));
  authTabRegister.setAttribute('aria-selected', String(!isLogin));
  authError.textContent = '';
}

async function onSubmit(e) {
  e.preventDefault();
  const username = authUsername.value.trim();
  const password = authPassword.value;
  authSubmit.disabled = true;
  authError.textContent = '';
  try {
    const user = mode === 'login'
      ? await login(username, password)
      : await register(username, password);
    applyUser(user);
    authForm.reset();
  } catch (err) {
    authError.textContent = err.message;
  } finally {
    authSubmit.disabled = false;
  }
}

export async function initAuth() {
  if (!authOverlay || !authForm) return null;

  authTabLogin.addEventListener('click', () => setMode('login'));
  authTabRegister.addEventListener('click', () => setMode('register'));
  authForm.addEventListener('submit', onSubmit);
  snakeColorInput.addEventListener('change', async () => {
    try {
      const color = await saveSnakeColor(snakeColorInput.value);
      document.dispatchEvent(new CustomEvent('snake-color-change', { detail: { color } }));
    } catch (err) {
      console.error(err);
      snakeColorInput.value = currentUser?.snake_color || '#22c55e';
    }
  });
  logoutBtn.addEventListener('click', async () => {
    await logout();
    location.reload();
  });

  try {
    const user = await fetchMe();
    if (user) applyUser(user);
    else showAuthOverlay();
  } catch {
    showAuthOverlay('No se pudo verificar la sesión. Intenta de nuevo.');
  }
  return currentUser;
}
