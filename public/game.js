import { createGame, stepGame, setDirection, answerQuestion, checkAnswer, getPointsForDifficulty, getRandomQuestion, getDifficultyForScore } from './snake-core.js';
import { CATEGORIES } from './questions.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const gridSizeEl = document.getElementById('gridSize');
const welcomeEl = document.getElementById('welcomeMsg');
const questionPanelEl = document.getElementById('questionPanel');
const questionMetaEl = document.getElementById('questionMeta');
const questionCountdownEl = document.getElementById('questionCountdown');
const questionTextEl = document.getElementById('questionText');
const questionOptionsEl = document.getElementById('questionOptions');
const categorySelectEl = document.getElementById('categorySelect');
const startScreenEl = document.getElementById('startScreen');
const startBtn = document.getElementById('startBtn');

// Config
const CELL_PX = 20;
const INITIAL_SPEED_MS = 120;

// State
let gameState = null;
let lastTime = 0;
let accumulator = 0;
let speedMs = INITIAL_SPEED_MS;
let running = false;
let started = false;
let renderedQuestion = null;
let selectedCategory = 'general';

// Countdown / Delay state
let isAnswering = false;
let countdownTimer = null;
let countdownSeconds = 0;

function resizeCanvas() {
  const grid = gameState?.gridSize ?? 16;
  canvas.width = grid * CELL_PX;
  canvas.height = grid * CELL_PX;
}

function draw() {
  const grid = gameState?.gridSize ?? 16;
  const cell = CELL_PX;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grid lines
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1;
  for (let i = 0; i <= grid; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cell, 0);
    ctx.lineTo(i * cell, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cell);
    ctx.lineTo(canvas.width, i * cell);
    ctx.stroke();
  }

  if (!gameState) return;

  // Food (only draw if exists)
  if (gameState.food) {
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(
      (gameState.food.x + 0.5) * cell,
      (gameState.food.y + 0.5) * cell,
      cell * 0.38,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Snake
  gameState.snake.forEach((seg, i) => {
    const hue = 120 - i * 2;
    ctx.fillStyle = `hsl(${hue}, 70%, ${i === 0 ? 45 : 35}%)`;
    ctx.fillRect(seg.x * cell + 1, seg.y * cell + 1, cell - 2, cell - 2);
  });

  if (gameState.gameOver) {
    drawGameOver();
  }
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px system-ui';
  ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 30);
  ctx.font = '20px system-ui';
  ctx.fillText(`Score final: ${gameState.score}`, canvas.width / 2, canvas.height / 2 + 10);
  ctx.font = '16px system-ui';
  ctx.fillText('Presiona ESPACIO para reiniciar', canvas.width / 2, canvas.height / 2 + 50);
}

function clearCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  isAnswering = false;
  countdownSeconds = 0;
  if (questionCountdownEl) questionCountdownEl.hidden = true;
}

function submitAnswer(chosenOption, clickedBtn) {
  if (!gameState?.pendingQuestion || isAnswering) return;
  isAnswering = true;

  const currentQuestion = gameState.pendingQuestion;
  const isCorrect = checkAnswer(currentQuestion.question, chosenOption);

  // Disable all buttons and highlight correct/wrong
  const buttons = Array.from(questionOptionsEl.querySelectorAll('.option-btn'));
  buttons.forEach(btn => {
    btn.disabled = true;
    if (checkAnswer(currentQuestion.question, btn.dataset.option)) {
      btn.classList.add('correct');
    } else if (btn === clickedBtn) {
      btn.classList.add('wrong');
    }
  });

  showFeedback(isCorrect);

  // Start 3-second countdown
  countdownSeconds = 3;
  questionCountdownEl.textContent = `Reanudando en ${countdownSeconds}s`;
  questionCountdownEl.hidden = false;

  countdownTimer = setInterval(() => {
    countdownSeconds -= 1;
    if (countdownSeconds > 0) {
      questionCountdownEl.textContent = `Reanudando en ${countdownSeconds}s`;
    } else {
      clearCountdown();
      gameState = answerQuestion(gameState, isCorrect);
      lastTime = performance.now();
      accumulator = 0;
      updateUI();
    }
  }, 1000);
}

function renderQuestionPanel() {
  const pending = gameState?.pendingQuestion ?? null;

  if (!pending) {
    clearCountdown();
    renderedQuestion = null;
    questionPanelEl.hidden = true;
    questionPanelEl.className = 'question-panel';
    questionOptionsEl.replaceChildren();
    return;
  }

  if (pending === renderedQuestion) return;
  renderedQuestion = pending;

  const { question, difficulty } = pending;
  const points = getPointsForDifficulty(difficulty);
  const label = difficulty === 'hard' ? 'Difícil' : difficulty === 'medium' ? 'Media' : 'Fácil';

  questionPanelEl.className = `question-panel ${difficulty}`;
  questionMetaEl.textContent = `${label} (+${points} / -${points} pts)`;
  questionTextEl.textContent = question.q;

  const buttons = question.options.map((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.dataset.option = opt;
    btn.textContent = `${idx + 1}. ${opt}`;
    btn.addEventListener('click', () => submitAnswer(opt, btn));
    return btn;
  });

  questionOptionsEl.replaceChildren(...buttons);
  questionPanelEl.hidden = false;
}

function updateUI() {
  if (!gameState) return;
  scoreEl.textContent = gameState.score;
  gridSizeEl.textContent = `${gameState.gridSize}×${gameState.gridSize}`;
  renderQuestionPanel();
}

function startGame() {
  clearCountdown();
  gameState = createGame(0, selectedCategory);
  running = true;
  started = true;
  if (welcomeEl) welcomeEl.hidden = true;
  if (startScreenEl) startScreenEl.hidden = true;
  lastTime = performance.now();
  accumulator = 0;
  resizeCanvas();
  updateUI();
}

function resetGame() {
  clearCountdown();
  gameState = createGame(0, selectedCategory);
  running = true;
  lastTime = performance.now();
  accumulator = 0;
  resizeCanvas();
  updateUI();
}

function gameLoop(timestamp) {
  if (!running) {
    draw();
    requestAnimationFrame(gameLoop);
    return;
  }
  if (!gameState) return;

  const delta = timestamp - lastTime;
  lastTime = timestamp;
  accumulator += delta;

  while (accumulator >= speedMs) {
    if (!gameState.pendingQuestion) {
      gameState = stepGame(gameState);
    }
    accumulator -= speedMs;
    if (gameState.gameOver) {
      running = false;
      break;
    }
  }

  const expectedWidth = gameState.gridSize * CELL_PX;
  if (canvas.width !== expectedWidth) resizeCanvas();

  draw();
  updateUI();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', e => {
  // Space: start / restart
  if (e.key === ' ') {
    e.preventDefault();
    if (!started) {
      startGame();
    } else if (gameState.gameOver) {
      resetGame();
    }
    return;
  }

  // Answer shortcut 1-4 when question pending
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

  // Arrow movement (only when playing, no question pending)
  if (!started || !running || gameState?.pendingQuestion) return;

  // Queue the next direction so rapid opposite-key presses don't cause instant death
  const dirMap = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };
  if (dirMap[e.key]) {
    e.preventDefault();
    const candidate = dirMap[e.key];
    const currentDir = gameState.direction;
    const opposite = candidate.x + currentDir.x === 0 && candidate.y + currentDir.y === 0;
    if (!opposite) {
      gameState = setDirection(gameState, candidate);
    }
  }
});

// Visual feedback
function showFeedback(correct) {
  const oldFill = ctx.fillStyle;
  ctx.fillStyle = correct ? 'rgba(76, 175, 80, 0.3)' : 'rgba(244, 67, 54, 0.3)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  setTimeout(() => { ctx.fillStyle = oldFill; }, 150);
}

// Init: populate category selector
function populateCategorySelect() {
  if (!categorySelectEl) return;
  categorySelectEl.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.icon} ${cat.name}`;
    categorySelectEl.appendChild(opt);
  });
  categorySelectEl.value = selectedCategory;
  categorySelectEl.addEventListener('change', (e) => {
    selectedCategory = e.target.value;
  });
}

populateCategorySelect();

if (startBtn) {
  startBtn.addEventListener('click', () => {
    if (!started) startGame();
  });
}

resizeCanvas();
requestAnimationFrame(gameLoop);
