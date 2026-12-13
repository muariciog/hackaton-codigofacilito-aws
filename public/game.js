import { createGame, stepGame, setDirection, answerQuestion, checkAnswer, getPointsForDifficulty, getRandomQuestion, getDifficultyForScore, getGridSize } from './snake-core.js';
import { CATEGORIES, QUESTIONS } from './questions.js';
import { THEME_DEFS, THEME_BY_ID } from './themes.js';
import { initAuth, isAuthenticated, showAuthOverlay, getCurrentUser, setUnlockedThemes } from './auth.js';
import { initLeaderboard, refreshLeaderboard } from './leaderboard.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const gridSizeEl = document.getElementById('gridSize');
const currentCategoryEl = document.getElementById('currentCategory');
const canvasWrapper = document.getElementById('canvasWrapper');
const startOverlay = document.getElementById('startOverlay');
const startBtn = document.getElementById('startBtn');
const categorySelectEl = document.getElementById('categorySelect');
const questionPanelEl = document.getElementById('questionPanel');
const questionMetaEl = document.getElementById('questionMeta');
const questionPointsEl = document.getElementById('questionPoints');
const questionCountdownEl = document.getElementById('questionCountdown');
const questionTimerEl = document.getElementById('questionTimer');
const questionTextEl = document.getElementById('questionText');
const questionOptionsEl = document.getElementById('questionOptions');
const rightSidebar = document.getElementById('rightSidebar');
const arenaBannerEl = document.getElementById('arenaBanner');
const powerupStatusEl = document.getElementById('powerupStatus');
const helpBtn = document.getElementById('helpBtn');
const helpOverlay = document.getElementById('helpOverlay');
const helpClose = document.getElementById('helpClose');
const customTopicInput = document.getElementById('customTopicInput');
const generateTopicBtn = document.getElementById('generateTopicBtn');
const aiTopicStatus = document.getElementById('aiTopicStatus');
const unlockToastEl = document.getElementById('unlockToast');

// Config - Fixed canvas size, variable internal grid
const CANVAS_SIZE = 640;
const INITIAL_SPEED_MS = 130;
const MIN_SPEED_MS = 55;
const SPEED_STEP_MS = 2;      // −2 ms por respuesta correcta (aceleración leve)
const QUESTION_TIME_MS = 5000; // 5 s para responder; se agota = incorrecta

// State
let gameState = null;
let lastTime = 0;
let accumulator = 0;
let speedMs = INITIAL_SPEED_MS;
let running = false;
let started = false;
let renderedQuestion = null;
let selectedCategory = 'general';
let maxGridSizeReached = 16;
let scoreSubmitted = false;

// Countdown / Delay state
let isAnswering = false;
let countdownTimer = null;
let countdownSeconds = 0;
let questionTimer = null;    // cuenta atrás de 5 s para responder
let questionDeadline = 0;
let questionTimedOut = false;

// Animations
let foodPulsePhase = 0;
let eatFlashAlpha = 0;
let eatFlashColor = 'rgba(163, 230, 53, 0.6)';

// Animación de expansión de arena: interpola el grid dibujado entre el
// tamaño anterior y el nuevo (zoom-out suave) + banner + pulso del wrapper.
const GRID_ANIM_MS = 800;
let displayedGrid = 16;
let gridAnim = null;

// Anti-repetición entre partidas: el set `asked` se persiste por categoría en
// localStorage. Solo al agotar todo el banco de la categoría se reinicia.
const askedKey = cat => `snake_asked_${cat}`;
function loadAsked(cat) {
  try {
    const saved = new Set(JSON.parse(localStorage.getItem(askedKey(cat)) || '[]'));
    const total = Object.values(QUESTIONS[cat] ?? {}).flat().length;
    return total > 0 && saved.size >= total ? new Set() : saved;
  } catch { return new Set(); }
}
function saveAsked() {
  try {
    localStorage.setItem(askedKey(gameState.category), JSON.stringify([...gameState.asked]));
  } catch { /* localStorage lleno o no disponible */ }
}

// Desbloqueo de temas: toast in-game al cruzar el umbral; la persistencia en el
// perfil la hace POST /api/scores al terminar la partida.
const toastedThemes = new Set();
let unlockToastTimer = null;
function checkThemeUnlocks() {
  const owned = new Set(getCurrentUser()?.unlockedThemes ?? []);
  for (const t of THEME_DEFS) {
    if (!t.unlockScore || owned.has(t.id) || toastedThemes.has(t.id)) continue;
    if (gameState.score >= t.unlockScore) {
      toastedThemes.add(t.id);
      showToast(`🎨 ¡Tema desbloqueado: ${t.icon} ${t.name}!`);
    }
  }
}
function showToast(text) {
  if (!unlockToastEl) return;
  unlockToastEl.textContent = text;
  unlockToastEl.classList.add('show');
  clearTimeout(unlockToastTimer);
  unlockToastTimer = setTimeout(() => unlockToastEl.classList.remove('show'), 3200);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function triggerGridAnim(to) {
  gridAnim = { from: displayedGrid, to, t0: performance.now() };
  canvasWrapper.classList.remove('arena-expand');
  void canvasWrapper.offsetWidth; // reinicia la animación CSS
  canvasWrapper.classList.add('arena-expand');
  if (arenaBannerEl) {
    arenaBannerEl.textContent = `⚡ Arena ampliada · ${to}×${to}`;
    arenaBannerEl.classList.remove('show');
    void arenaBannerEl.offsetWidth;
    arenaBannerEl.classList.add('show');
  }
}

// Snake color helpers
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  if (max === min) { h = s = 0; }
  else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

let baseHsl = hexToHsl('#22c55e');
let lightArena = false;

// Acento del tema activo (grid del canvas y texto de Game Over).
let accentHex = THEME_BY_ID.default.accent;
document.addEventListener('theme-change', e => {
  accentHex = THEME_BY_ID[e.detail?.id]?.accent ?? THEME_BY_ID.default.accent;
});

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function setSnakeColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
  baseHsl = hexToHsl(hex);
  // Colores oscuros sobre fondo oscuro no se ven: usa arena blanca para contrastar.
  lightArena = relativeLuminance(hex) < 0.2;
  canvas.style.background = lightArena ? '#ffffff' : '';
}

document.addEventListener('snake-color-change', e => setSnakeColor(e.detail?.color));

function getCellSize(gridSize) {
  return CANVAS_SIZE / gridSize;
}

// El buffer del canvas se dimensiona a los píxeles reales del wrapper
// (tamaño visual × devicePixelRatio) y el dibujo se hace en coordenadas
// lógicas de CANVAS_SIZE vía setTransform → nítido en cualquier pantalla.
function resizeCanvas() {
  const rect = canvasWrapper.getBoundingClientRect();
  const cssSize = Math.max(64, Math.round(Math.min(rect.width, rect.height) || CANVAS_SIZE));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.round(cssSize * dpr);
  if (canvas.width === px && canvas.height === px) return;
  canvas.width = px;
  canvas.height = px;
  ctx.setTransform(px / CANVAS_SIZE, 0, 0, px / CANVAS_SIZE, 0, 0);
}

// Escalado del stage de escritorio: el layout se dibuja a 1400×900 fijos y se
// ajusta entero a la ventana → se ve idéntico en cualquier resolución.
// En móvil (media query) el stage fluye en columna y no se escala.
const STAGE_W = 1400;
const STAGE_H = 900;
const stageEl = document.getElementById('stage');
const mobileMq = window.matchMedia('(max-width: 850px), (max-height: 540px)');

function fitStage() {
  if (!stageEl) { resizeCanvas(); return; }
  if (mobileMq.matches) {
    stageEl.style.zoom = '';
    stageEl.style.transform = '';
  } else {
    const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    if ('zoom' in stageEl.style) { stageEl.style.zoom = s; stageEl.style.transform = ''; }
    else { stageEl.style.transform = `scale(${s})`; }
  }
  resizeCanvas();
}

window.addEventListener('resize', fitStage);
window.addEventListener('orientationchange', fitStage);
if (mobileMq.addEventListener) mobileMq.addEventListener('change', fitStage);

function drawGrid(grid, cell) {
  ctx.strokeStyle = lightArena ? 'rgba(15, 23, 42, 0.12)' : hexToRgba(accentHex, 0.05);
  ctx.lineWidth = Math.max(0.5, cell * 0.05);
  for (let i = 0; i <= grid; i++) {
    const pos = i * cell;
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, canvas.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(canvas.width, pos); ctx.stroke();
  }
}

function drawFood(grid, cell) {
  if (!gameState?.food) return;
  foodPulsePhase += 0.08;
  const pulse = Math.sin(foodPulsePhase) * 0.15 + 0.85;
  const radius = cell * 0.35 * pulse;
  const cx = (gameState.food.x + 0.5) * cell;
  const cy = (gameState.food.y + 0.5) * cell;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 2.5);
  gradient.addColorStop(0, 'rgba(229, 57, 53, 0.3)');
  gradient.addColorStop(1, 'rgba(229, 57, 53, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e53935';
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath(); ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.25, 0, Math.PI * 2); ctx.fill();
}

const POWERUP_STYLE = {
  speed: { color: '#f59e0b', icon: '⚡', label: 'Turbo' },
  invincible: { color: '#a78bfa', icon: '🛡', label: 'Invencible' },
  inverse: { color: '#f87171', icon: '🙃', label: 'Controles invertidos' },
  doubletap: { color: '#fb923c', icon: '✌️', label: 'Doble toque' },
  trap: { color: '#84cc16', icon: '🍏', label: 'Manzana trampa' },
};
// Orden de prioridad para el aro de la cabeza si hay varios efectos activos
const EFFECT_RING = { invincible: 'rgba(167, 139, 250, 0.95)', speed: 'rgba(245, 158, 11, 0.95)', inverse: 'rgba(248, 113, 113, 0.95)', doubletap: 'rgba(251, 146, 60, 0.95)' };

function drawPowerup(grid, cell) {
  const p = gameState?.powerup;
  if (!p) return;
  // Parpadea cuando le queda poco tiempo en pantalla
  if (p.ttl < 20 && Math.floor(p.ttl / 4) % 2 === 0) return;
  const style = POWERUP_STYLE[p.type] ?? POWERUP_STYLE.speed;
  const pulse = Math.sin(foodPulsePhase * 1.4) * 0.12 + 0.88;
  const cx = (p.x + 0.5) * cell;
  const cy = (p.y + 0.5) * cell;
  const radius = cell * 0.42 * pulse;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 2.2);
  gradient.addColorStop(0, style.color + '55');
  gradient.addColorStop(1, style.color + '00');
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 15, 26, 0.85)'; ctx.fill();
  ctx.strokeStyle = style.color; ctx.lineWidth = Math.max(1, cell * 0.08); ctx.stroke();
  ctx.font = `${Math.max(10, cell * 0.55)}px serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(style.icon, cx, cy + cell * 0.03);
}

function drawSnake(grid, cell) {
  if (!gameState?.snake) return;
  const { h, s, l } = baseHsl;
  gameState.snake.forEach((seg, i) => {
    const progress = i / Math.max(1, gameState.snake.length - 1);
    const segmentHue = (h + progress * 30) % 360;
    const lightness = l - progress * 15;
    const alpha = 1 - progress * 0.3;
    ctx.fillStyle = `hsla(${segmentHue}, ${s}%, ${lightness}%, ${alpha})`;
    const x = seg.x * cell + Math.max(0.5, cell * 0.05);
    const y = seg.y * cell + Math.max(0.5, cell * 0.05);
    const w = cell - Math.max(1, cell * 0.1);
    const h_ = cell - Math.max(1, cell * 0.1);
    const radius = Math.max(1.5, cell * 0.2);
    ctx.beginPath(); ctx.roundRect(x, y, w, h_, radius); ctx.fill();
    if (i === 0) {
      // Aros de efectos activos en la cabeza (uno por efecto, interior→exterior)
      const eff = gameState.effects ?? {};
      let ring = 0;
      for (const [type, color] of Object.entries(EFFECT_RING)) {
        if (eff[type] > 0) {
          const pad = 1 + ring * 3;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.5, cell * 0.1);
          ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + pad * 2, h_ + pad * 2, radius + pad); ctx.stroke();
          ring++;
        }
      }
      const eyeSize = Math.max(1.5, cell * 0.1);
      const eyeOffset = cell * 0.22;
      const dir = gameState.direction;
      ctx.fillStyle = '#050a12';
      let eye1x = x + w/2, eye1y = y + h_/2;
      let eye2x = x + w/2, eye2y = y + h_/2;
      if (dir.x === 1) { eye1x += eyeOffset; eye1y -= eyeOffset; eye2x += eyeOffset; eye2y += eyeOffset; }
      else if (dir.x === -1) { eye1x -= eyeOffset; eye1y -= eyeOffset; eye2x -= eyeOffset; eye2y += eyeOffset; }
      else if (dir.y === -1) { eye1x -= eyeOffset; eye1y -= eyeOffset; eye2x += eyeOffset; eye2y -= eyeOffset; }
      else { eye1x -= eyeOffset; eye1y += eyeOffset; eye2x += eyeOffset; eye2y += eyeOffset; }
      ctx.beginPath(); ctx.arc(eye1x, eye1y, eyeSize, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(eye2x, eye2y, eyeSize, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawEatFlash() {
  if (eatFlashAlpha > 0) {
    ctx.fillStyle = eatFlashColor.replace(/[\d.]+\)$/, eatFlashAlpha + ')');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    eatFlashAlpha *= 0.92;
    if (eatFlashAlpha < 0.02) eatFlashAlpha = 0;
  }
}

function drawGameOver() {
  const w = CANVAS_SIZE; const h = CANVAS_SIZE;
  const fs = 1.375; // matches --fs-scale
  ctx.fillStyle = 'rgba(10, 15, 26, 0.92)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = `700 ${1.5 * fs}rem "Space Grotesk", system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(248, 113, 113, 0.6)'; ctx.shadowBlur = 20;
  ctx.fillStyle = '#f87171'; ctx.fillText('GAME OVER', w / 2, h / 2 - 30);
  ctx.shadowBlur = 0;
  ctx.font = `500 ${1 * fs}rem "IBM Plex Mono", monospace`;
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)'; ctx.fillText(`Puntuación final: ${gameState.score}`, w / 2, h / 2 + 10);
  ctx.font = `400 ${0.85 * fs}rem "Space Grotesk", system-ui, sans-serif`;
  ctx.fillStyle = hexToRgba(accentHex, 0.8); ctx.fillText(`Arena máxima: ${maxGridSizeReached}×${maxGridSizeReached}`, w / 2, h / 2 + 40);
  ctx.font = `400 ${0.75 * fs}rem "Space Grotesk", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(100, 116, 139, 0.8)';
  const restartHint = (navigator.maxTouchPoints > 0) ? 'Toca la pantalla para reiniciar' : 'Presiona ESPACIO para reiniciar';
  ctx.fillText(restartHint, w / 2, h / 2 + 75);
}

function clearQuestionTimer() {
  if (questionTimer) { clearInterval(questionTimer); questionTimer = null; }
  questionTimerEl.hidden = true; questionTimerEl.classList.remove('urgent');
}

function startQuestionTimer() {
  clearQuestionTimer();
  questionTimedOut = false;
  questionDeadline = performance.now() + QUESTION_TIME_MS;
  questionTimerEl.hidden = false;
  questionTimerEl.classList.remove('urgent');
  questionTimerEl.textContent = `⏱ ${QUESTION_TIME_MS / 1000}s`;
  questionTimer = setInterval(() => {
    const remain = questionDeadline - performance.now();
    if (remain <= 0) { clearQuestionTimer(); submitAnswer(null); return; }
    questionTimerEl.textContent = `⏱ ${Math.ceil(remain / 1000)}s`;
    questionTimerEl.classList.toggle('urgent', remain <= 2000);
  }, 100);
}

function clearCountdown() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  isAnswering = false; countdownSeconds = 0;
  questionCountdownEl.hidden = true; questionCountdownEl.classList.remove('visible');
  clearQuestionTimer();
}

function submitAnswer(chosenOption, clickedBtn) {
  if (!gameState?.pendingQuestion || isAnswering) return;
  isAnswering = true;
  clearQuestionTimer();
  const currentQuestion = gameState.pendingQuestion;
  questionTimedOut = chosenOption == null; // sin respuesta antes de los 5 s
  const isCorrect = !questionTimedOut && checkAnswer(currentQuestion.question, chosenOption);
  const buttons = Array.from(questionOptionsEl.querySelectorAll('.option-btn'));
  buttons.forEach(btn => {
    btn.disabled = true;
    if (checkAnswer(currentQuestion.question, btn.dataset.option)) btn.classList.add('correct');
    else if (btn === clickedBtn) btn.classList.add('wrong');
  });
  eatFlashAlpha = 0.4;
  eatFlashColor = isCorrect ? 'rgba(163, 230, 53, 0.5)' : 'rgba(248, 113, 113, 0.5)';
  countdownSeconds = 3;
  const resumeLabel = () => questionTimedOut
    ? `⏱ Tiempo agotado · Reanudando en ${countdownSeconds}s`
    : `Reanudando en ${countdownSeconds}s`;
  questionCountdownEl.textContent = resumeLabel();
  questionCountdownEl.hidden = false; questionCountdownEl.classList.add('visible');
  countdownTimer = setInterval(() => {
    countdownSeconds -= 1;
    if (countdownSeconds > 0) questionCountdownEl.textContent = resumeLabel();
    else {
      clearCountdown();
      gameState = answerQuestion(gameState, isCorrect);
      if (gameState.debuffApplied) {
        const d = POWERUP_STYLE[gameState.debuffApplied];
        showToast(`${d.icon} ¡Penalización! ${d.label}`);
      }
      lastTime = performance.now(); accumulator = 0; updateUI();
    }
  }, 1000);
}

function renderQuestionPanel() {
  const pending = gameState?.pendingQuestion ?? null;
  if (!pending) {
    clearCountdown(); renderedQuestion = null;
    questionPanelEl.hidden = true; questionPanelEl.classList.remove('visible');
    questionPanelEl.className = 'sidebar-panel question-panel'; questionOptionsEl.replaceChildren();
    return;
  }
  if (pending === renderedQuestion) return;
  renderedQuestion = pending;
  saveAsked();
  const { question, difficulty } = pending;
  const points = getPointsForDifficulty(difficulty);
  const label = difficulty === 'hard' ? 'DIFÍCIL' : difficulty === 'medium' ? 'MEDIA' : 'FÁCIL';
  questionPanelEl.className = `sidebar-panel question-panel ${difficulty}`;
  questionMetaEl.textContent = label;
  questionPointsEl.textContent = `+${points} / -${points} pts`;
  questionTextEl.textContent = question.q;
  const buttons = question.options.map((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'option-btn'; btn.dataset.option = opt;
    btn.textContent = `${idx + 1}. ${opt}`;
    btn.addEventListener('click', () => submitAnswer(opt, btn));
    return btn;
  });
  questionOptionsEl.replaceChildren(...buttons);
  startQuestionTimer();
  requestAnimationFrame(() => { questionPanelEl.hidden = false; requestAnimationFrame(() => questionPanelEl.classList.add('visible')); });
}

function updateUI() {
  if (!gameState) return;
  if (gameState.gridSize > maxGridSizeReached) {
    maxGridSizeReached = gameState.gridSize;
    triggerGridAnim(gameState.gridSize);
  }
  scoreEl.textContent = gameState.score;
  gridSizeEl.textContent = `${maxGridSizeReached}×${maxGridSizeReached}`;
  currentCategoryEl.textContent = CATEGORIES.find(c => c.id === gameState.category)?.name ?? gameState.category;
  // Efectos activos con cuenta regresiva aproximada en segundos
  if (powerupStatusEl) {
    const eff = gameState.effects ?? {};
    const secs = ticks => Math.ceil(ticks * speedMs / 1000);
    const parts = Object.keys(EFFECT_RING)
      .filter(k => eff[k] > 0)
      .map(k => `${POWERUP_STYLE[k].icon} ${secs(eff[k])}s`);
    powerupStatusEl.textContent = parts.length ? parts.join(' ') : '—';
  }
  checkThemeUnlocks();
  renderQuestionPanel();
}

// Sidebar visibility control
function hideRightSidebar() {
  if (rightSidebar) rightSidebar.classList.add('hidden');
}

function showRightSidebar() {
  if (rightSidebar) rightSidebar.classList.remove('hidden');
}

async function submitScore() {
  if (scoreSubmitted || !gameState) return;
  scoreSubmitted = true;
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: gameState.score, category: gameState.category }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.unlockedThemes) setUnlockedThemes(data.unlockedThemes);
  } catch { /* sin conexión: la partida no se guarda */ }
  refreshLeaderboard();
}

function startGame() {
  if (!isAuthenticated()) { showAuthOverlay(); return; }
  clearCountdown();
  gameState = createGame(0, selectedCategory);
  gameState.asked = loadAsked(selectedCategory);
  toastedThemes.clear();
  maxGridSizeReached = 16;
  displayedGrid = 16; gridAnim = null;
  canvasWrapper.classList.remove('arena-expand');
  scoreSubmitted = false;
  running = true; started = true;
  startOverlay.classList.add('hidden');
  canvasWrapper.classList.remove('game-over');
  lastTime = performance.now(); accumulator = 0; speedMs = INITIAL_SPEED_MS;
  hideRightSidebar(); // Hide guide + category selector during gameplay
  resizeCanvas(); updateUI(); canvasWrapper.focus();
}

function resetGame() {
  if (!isAuthenticated()) { showAuthOverlay(); return; }
  clearCountdown();
  gameState = createGame(0, selectedCategory);
  gameState.asked = loadAsked(selectedCategory);
  toastedThemes.clear();
  maxGridSizeReached = 16;
  displayedGrid = 16; gridAnim = null;
  canvasWrapper.classList.remove('arena-expand');
  scoreSubmitted = false;
  running = true; started = true;
  canvasWrapper.classList.remove('game-over');
  startOverlay.classList.add('hidden');
  lastTime = performance.now(); accumulator = 0; speedMs = INITIAL_SPEED_MS;
  hideRightSidebar(); // Also hide sidebar on restart
  resizeCanvas(); updateUI(); canvasWrapper.focus();
}

function gameLoop(timestamp) {
  if (!running) { draw(); requestAnimationFrame(gameLoop); return; }
  if (!gameState) return;
  const delta = timestamp - lastTime;
  lastTime = timestamp;
  accumulator += delta;
  // La velocidad base sube levemente con cada respuesta correcta
  speedMs = Math.max(MIN_SPEED_MS, INITIAL_SPEED_MS - (gameState.correctAnswers ?? 0) * SPEED_STEP_MS);
  // Turbo activo: la serpiente avanza más rápido por tick
  const tickMs = gameState.effects?.speed > 0
    ? Math.max(MIN_SPEED_MS, Math.round(speedMs * 0.55))
    : speedMs;
  while (accumulator >= tickMs) {
    if (!gameState.pendingQuestion) {
      gameState = stepGame(gameState);
      if (gameState.gridSize < maxGridSizeReached) gameState = { ...gameState, gridSize: maxGridSizeReached };
      if (gameState.pendingQuestion) { eatFlashAlpha = 0.35; eatFlashColor = hexToRgba(accentHex, 0.5); }
    }
    accumulator -= tickMs;
    if (gameState.gameOver) { running = false; canvasWrapper.classList.add('game-over'); showRightSidebar(); submitScore(); break; } // Show sidebar on game over
  }
  draw(); updateUI(); requestAnimationFrame(gameLoop);
}

function draw() {
  const targetGrid = gameState ? Math.max(gameState.gridSize, maxGridSizeReached) : 16;
  let renderGrid = targetGrid;
  if (gridAnim) {
    const t = Math.min(1, (performance.now() - gridAnim.t0) / GRID_ANIM_MS);
    renderGrid = gridAnim.from + (gridAnim.to - gridAnim.from) * easeOutCubic(t);
    if (t >= 1) { gridAnim = null; renderGrid = targetGrid; }
  }
  displayedGrid = renderGrid;
  const cell = getCellSize(renderGrid);
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  drawGrid(renderGrid, cell);
  if (!gameState) return;
  drawFood(renderGrid, cell);
  drawPowerup(renderGrid, cell);
  drawSnake(renderGrid, cell);
  drawEatFlash();
  if (gameState.gameOver) drawGameOver();
}

window.addEventListener('keydown', e => {
  if (e.key === ' ') {
    if (e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    if (!started) startGame();
    else if (gameState?.gameOver) resetGame();
    return;
  }
  if (gameState?.pendingQuestion && !isAnswering) {
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < 4 && e.key >= '1' && e.key <= '4') {
      e.preventDefault();
      const buttons = Array.from(questionOptionsEl.querySelectorAll('.option-btn'));
      const btn = buttons[idx];
      const chosen = gameState.pendingQuestion.question.options[idx];
      if (chosen !== undefined && btn) submitAnswer(chosen, btn);
    }
    return;
  }
  if (!started || !running || gameState?.pendingQuestion) return;
  const dirMap = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
  if (dirMap[e.key]) {
    e.preventDefault();
    applyDirection(dirMap[e.key]);
  }
});

// Dirección "armada" por el primer toque cuando el debuff doubletap está activo
let doubleTapPending = null;

function applyDirection(dir) {
  if (!started || !running || !gameState || gameState.pendingQuestion || gameState.gameOver) return;
  const eff = gameState.effects ?? {};
  if (eff.doubletap > 0) {
    if (doubleTapPending && doubleTapPending.x === dir.x && doubleTapPending.y === dir.y) {
      doubleTapPending = null; // segundo toque igual: confirma el giro
    } else {
      doubleTapPending = dir;  // primer toque solo arma la dirección
      return;
    }
  }
  // Controles invertidos: la dirección pulsada se invierte
  if (eff.inverse > 0) dir = { x: -dir.x, y: -dir.y };
  const currentDir = gameState.direction;
  const opposite = dir.x + currentDir.x === 0 && dir.y + currentDir.y === 0;
  if (!opposite) gameState = setDirection(gameState, dir);
}

// Controles táctiles: D-pad y swipe sobre el canvas
document.querySelectorAll('#touchPad [data-dir]').forEach(btn => {
  const dirs = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); applyDirection(dirs[btn.dataset.dir]); });
});

let swipeStart = null;
canvasWrapper.addEventListener('touchstart', e => {
  swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvasWrapper.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
canvasWrapper.addEventListener('touchend', e => {
  if (!swipeStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - swipeStart.x;
  const dy = t.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
    // Tap: iniciar o reiniciar (equivale a Space)
    if (!started) startGame();
    else if (gameState?.gameOver) resetGame();
    return;
  }
  const dir = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  applyDirection(dir);
}, { passive: true });

canvasWrapper.addEventListener('click', () => canvasWrapper.focus());

// Genera preguntas de un tema libre con IA (Bedrock) y las activa como
// categoría 'custom' para la siguiente partida.
generateTopicBtn?.addEventListener('click', async () => {
  const topic = (customTopicInput?.value ?? '').trim();
  if (topic.length < 3) {
    aiTopicStatus.textContent = 'Escribe un tema (mín. 3 caracteres)';
    return;
  }
  generateTopicBtn.disabled = true;
  aiTopicStatus.textContent = '⏳ Generando preguntas con IA…';
  try {
    const res = await fetch('/api/questions/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Error al generar preguntas');
    QUESTIONS.custom = data.questions;
    localStorage.removeItem(askedKey('custom'));
    const cat = CATEGORIES.find(c => c.id === 'custom');
    if (cat) cat.name = `IA: ${topic}`;
    else CATEGORIES.push({ id: 'custom', name: `IA: ${topic}`, icon: '✨' });
    populateCategorySelect();
    selectedCategory = 'custom';
    categorySelectEl.value = 'custom';
    const total = Object.values(data.questions).flat().length;
    aiTopicStatus.textContent = `✓ ${total} preguntas de "${topic}" listas`;
  } catch (err) {
    aiTopicStatus.textContent = `✗ ${err.message || 'No se pudo generar. Intenta de nuevo.'}`;
  } finally {
    generateTopicBtn.disabled = false;
  }
});

helpBtn?.addEventListener('click', () => { helpOverlay.hidden = false; });
helpClose?.addEventListener('click', () => { helpOverlay.hidden = true; });
helpOverlay?.addEventListener('click', e => { if (e.target === helpOverlay) helpOverlay.hidden = true; });

function populateCategorySelect() {
  if (!categorySelectEl) return;
  categorySelectEl.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.id; opt.textContent = `${cat.icon} ${cat.name}`;
    categorySelectEl.appendChild(opt);
  });
  categorySelectEl.value = selectedCategory;
  categorySelectEl.addEventListener('change', (e) => { selectedCategory = e.target.value; });
}

populateCategorySelect();

if (startBtn) startBtn.addEventListener('click', () => { if (!started) startGame(); });

initAuth().then(user => { if (user?.snakeColor) setSnakeColor(user.snakeColor); });
initLeaderboard();

fitStage();
requestAnimationFrame(gameLoop);