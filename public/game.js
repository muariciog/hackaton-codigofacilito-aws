import { createGame, stepGame, setDirection, answerQuestion, checkAnswer, getPointsForDifficulty, getRandomQuestion, getDifficultyForScore, getGridSize } from './snake-core.js';
import { CATEGORIES } from './questions.js';
import { initAuth, isAuthenticated, showAuthOverlay } from './auth.js';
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
const questionTextEl = document.getElementById('questionText');
const questionOptionsEl = document.getElementById('questionOptions');
const rightSidebar = document.getElementById('rightSidebar');

// Config - Fixed canvas size, variable internal grid
const CANVAS_SIZE = 640;
const INITIAL_SPEED_MS = 120;
const MIN_SPEED_MS = 55;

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

// Animations
let foodPulsePhase = 0;
let eatFlashAlpha = 0;
let eatFlashColor = 'rgba(163, 230, 53, 0.6)';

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

function resizeCanvas() {
  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  canvas.style.width = CANVAS_SIZE + 'px';
  canvas.style.height = CANVAS_SIZE + 'px';
}

function drawGrid(grid, cell) {
  ctx.strokeStyle = lightArena ? 'rgba(15, 23, 42, 0.12)' : 'rgba(6, 182, 212, 0.04)';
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
  const w = canvas.width; const h = canvas.height;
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
  ctx.fillStyle = 'rgba(6, 182, 212, 0.8)'; ctx.fillText(`Arena máxima: ${maxGridSizeReached}×${maxGridSizeReached}`, w / 2, h / 2 + 40);
  ctx.font = `400 ${0.75 * fs}rem "Space Grotesk", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(100, 116, 139, 0.8)'; ctx.fillText('Presiona ESPACIO para reiniciar', w / 2, h / 2 + 75);
}

function clearCountdown() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  isAnswering = false; countdownSeconds = 0;
  questionCountdownEl.hidden = true; questionCountdownEl.classList.remove('visible');
}

function submitAnswer(chosenOption, clickedBtn) {
  if (!gameState?.pendingQuestion || isAnswering) return;
  isAnswering = true;
  const currentQuestion = gameState.pendingQuestion;
  const isCorrect = checkAnswer(currentQuestion.question, chosenOption);
  const buttons = Array.from(questionOptionsEl.querySelectorAll('.option-btn'));
  buttons.forEach(btn => {
    btn.disabled = true;
    if (checkAnswer(currentQuestion.question, btn.dataset.option)) btn.classList.add('correct');
    else if (btn === clickedBtn) btn.classList.add('wrong');
  });
  eatFlashAlpha = 0.4;
  eatFlashColor = isCorrect ? 'rgba(163, 230, 53, 0.5)' : 'rgba(248, 113, 113, 0.5)';
  countdownSeconds = 3;
  questionCountdownEl.textContent = `Reanudando en ${countdownSeconds}s`;
  questionCountdownEl.hidden = false; questionCountdownEl.classList.add('visible');
  countdownTimer = setInterval(() => {
    countdownSeconds -= 1;
    if (countdownSeconds > 0) questionCountdownEl.textContent = `Reanudando en ${countdownSeconds}s`;
    else { clearCountdown(); gameState = answerQuestion(gameState, isCorrect); lastTime = performance.now(); accumulator = 0; updateUI(); }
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
  requestAnimationFrame(() => { questionPanelEl.hidden = false; requestAnimationFrame(() => questionPanelEl.classList.add('visible')); });
}

function updateUI() {
  if (!gameState) return;
  scoreEl.textContent = gameState.score;
  gridSizeEl.textContent = `${maxGridSizeReached}×${maxGridSizeReached}`;
  currentCategoryEl.textContent = CATEGORIES.find(c => c.id === gameState.category)?.name ?? gameState.category;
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
    await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: gameState.score, category: gameState.category }),
    });
  } catch { /* sin conexión: la partida no se guarda */ }
  refreshLeaderboard();
}

function startGame() {
  if (!isAuthenticated()) { showAuthOverlay(); return; }
  clearCountdown();
  gameState = createGame(0, selectedCategory);
  maxGridSizeReached = 16;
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
  maxGridSizeReached = 16;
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
  while (accumulator >= speedMs) {
    if (!gameState.pendingQuestion) {
      gameState = stepGame(gameState);
      if (gameState.gridSize > maxGridSizeReached) maxGridSizeReached = gameState.gridSize;
      if (gameState.gridSize < maxGridSizeReached) gameState = { ...gameState, gridSize: maxGridSizeReached };
      if (gameState.pendingQuestion) { eatFlashAlpha = 0.35; eatFlashColor = 'rgba(6, 182, 212, 0.5)'; }
    }
    accumulator -= speedMs;
    if (gameState.gameOver) { running = false; canvasWrapper.classList.add('game-over'); showRightSidebar(); submitScore(); break; } // Show sidebar on game over
  }
  draw(); updateUI(); requestAnimationFrame(gameLoop);
}

function draw() {
  const grid = gameState?.gridSize ?? 16;
  const renderGrid = Math.max(grid, maxGridSizeReached);
  const cell = getCellSize(renderGrid);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid(renderGrid, cell);
  if (!gameState) return;
  drawFood(renderGrid, cell);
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
    const candidate = dirMap[e.key];
    const currentDir = gameState.direction;
    const opposite = candidate.x + currentDir.x === 0 && candidate.y + currentDir.y === 0;
    if (!opposite) gameState = setDirection(gameState, candidate);
  }
});

canvasWrapper.addEventListener('click', () => canvasWrapper.focus());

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

initAuth().then(user => { if (user?.snake_color) setSnakeColor(user.snake_color); });
initLeaderboard();

resizeCanvas();
requestAnimationFrame(gameLoop);