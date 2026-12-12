const authOverlay = document.getElementById('authOverlay');
const authError = document.getElementById('authError');
const googleLogin = document.getElementById('googleLogin');
const userBar = document.getElementById('userBar');
const userName = document.getElementById('userName');
const snakeColorInput = document.getElementById('snakeColor');
const logoutBtn = document.getElementById('logoutBtn');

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
  googleLogin.focus();
}

export function hideAuthOverlay() {
  authOverlay.hidden = true;
  authError.textContent = '';
}

// El login es un redirect a /auth/login (Cognito + Google): no viajan credenciales.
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

function applyUser(user) {
  currentUser = user;
  userName.textContent = user.username;
  if (user.snakeColor) snakeColorInput.value = user.snakeColor;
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
