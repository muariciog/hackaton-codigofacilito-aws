/**
 * Core Snake game logic: state management, step simulation, and arena progression.
 * Pure functions — no DOM or I/O.
 */
import {
  getDifficultyForScore,
  getPointsForDifficulty,
  getRandomQuestion,
  checkAnswer,
} from './questions.js';

/**
 * Returns the grid size (number of cells per side) for a given score.
 * Starts at 16x16, increases every 10 points up to score 50 (max 64x64):
 * Score 0-9: 16x16
 * Score 10-19: 24x24
 * Score 20-29: 32x32
 * Score 30-39: 40x40
 * Score 40-49: 48x48
 * Score >=50: 64x64
 */
export function getGridSize(score) {
  if (score >= 50) return 64;
  if (score >= 40) return 48;
  if (score >= 30) return 40;
  if (score >= 20) return 32;
  if (score >= 10) return 24;
  return 16;
}

/**
 * Creates a fresh game state on the current grid size.
 * Accepts optional category for question filtering.
 */
export function createGame(score = 0, category = 'general') {
  const gridSize = getGridSize(score);
  return {
    gridSize,
    snake: [{ x: Math.floor(gridSize / 2), y: Math.floor(gridSize / 2) }],
    direction: { x: 1, y: 0 },
    lastSteppedDir: { x: 1, y: 0 },
    food: spawnFood(gridSize, [{ x: Math.floor(gridSize / 2), y: Math.floor(gridSize / 2) }]),
    score,
    gameOver: false,
    pendingQuestion: null, // { question, difficulty }
    category,
    asked: new Set(), // textos `q` ya preguntados: no se repiten en la partida
    powerup: null, // { x, y, type, ttl } — pickup visible en la arena
    effects: { speed: 0, invincible: 0, inverse: 0, doubletap: 0 }, // ticks restantes
    growthPending: 0, // segmentos por crecer (1 por tick) tras respuestas correctas
    correctAnswers: 0, // aciertos acumulados: suben la velocidad base en el frontend
  };
}

// Powerups y trampas: aparecen aleatoriamente en una celda libre, viven
// POWERUP_TTL_TICKS y se recogen como la comida (sin pregunta ni crecer).
// 'speed' e 'invincible' son beneficiosos; 'inverse' (controles invertidos) y
// 'doubletap' (doble toque para girar) son debuffs; 'trap' es la manzana
// trampa: resta TRAP_SCORE_PENALTY puntos al instante.
// Los negativos son más frecuentes que los buffs (pesos) y duran más tanto en
// pantalla (DEBUFF_TTL_TICKS) como de efecto (DEBUFF_EFFECT_TICKS).
export const POWERUP_DEFS = {
  speed:      { kind: 'buff',   weight: 12 },
  invincible: { kind: 'buff',   weight: 8 },
  inverse:    { kind: 'debuff', weight: 26 },
  doubletap:  { kind: 'debuff', weight: 26 },
  trap:       { kind: 'hazard', weight: 28 },
};
export const POWERUP_TYPES = Object.keys(POWERUP_DEFS);
export const POWERUP_TTL_TICKS = 70;    // ~8 s en pantalla (buffs)
export const DEBUFF_TTL_TICKS = 110;    // ~13 s: los negativos duran más en pantalla
export const BUFF_EFFECT_TICKS = 45;    // ~5 s de efecto
export const DEBUFF_EFFECT_TICKS = 80;  // ~9 s: los debuffs duran más que los buffs
export const DEBUFF_TYPES = POWERUP_TYPES.filter(t => POWERUP_DEFS[t].kind === 'debuff');
export const TRAP_SCORE_PENALTY = 5;
export const POWERUP_SPAWN_CHANCE = 0.012; // probabilidad de spawn por tick

/**
 * Spawns food at a random cell not occupied by the snake.
 */
function spawnFood(gridSize, snake) {
  let food;
  do {
    food = {
      x: Math.floor(Math.random() * gridSize),
      y: Math.floor(Math.random() * gridSize),
    };
  } while (snake.some(seg => seg.x === food.x && seg.y === food.y));
  return food;
}

/**
 * Spawns a powerup at a random free cell (fuera de la serpiente, la comida y
 * otro powerup). Devuelve null si no encuentra celda libre.
 */
function pickPowerupType(rand) {
  let roll = rand() * 100;
  for (const [type, def] of Object.entries(POWERUP_DEFS)) {
    roll -= def.weight;
    if (roll < 0) return type;
  }
  return 'speed';
}

function spawnPowerup(gridSize, snake, food, rand) {
  const type = pickPowerupType(rand);
  for (let tries = 0; tries < 100; tries++) {
    const pos = {
      x: Math.floor(rand() * gridSize),
      y: Math.floor(rand() * gridSize),
    };
    const occupied = snake.some(s => s.x === pos.x && s.y === pos.y)
      || (food && food.x === pos.x && food.y === pos.y);
    if (!occupied) {
      const ttl = POWERUP_DEFS[type].kind === 'buff' ? POWERUP_TTL_TICKS : DEBUFF_TTL_TICKS;
      return { ...pos, type, ttl };
    }
  }
  return null;
}

/**
 * Advances the game by one tick.
 * Returns a new state object (immutability).
 * If snake eats food, sets pendingQuestion and pauses movement until answered.
 * Snake grows by 1 immediately when eating.
 */
export function stepGame(state, rand = Math.random) {
  if (state.gameOver) return { ...state };
  if (state.pendingQuestion) return { ...state }; // paused waiting for answer

  // Timers: los efectos activos y el powerup en pantalla corren por tick.
  const effects = {};
  for (const key of POWERUP_TYPES) {
    if (key === 'trap') continue; // la trampa es instantánea, sin timer
    effects[key] = Math.max(0, (state.effects?.[key] ?? 0) - 1);
  }
  let powerup = state.powerup ?? null;
  if (powerup) {
    powerup = { ...powerup, ttl: powerup.ttl - 1 };
    if (powerup.ttl <= 0) powerup = null;
  }
  // Spawn aleatorio: como mucho un powerup a la vez en la arena.
  if (!powerup && rand() < POWERUP_SPAWN_CHANCE) {
    powerup = spawnPowerup(state.gridSize, state.snake, state.food, rand);
  }

  const head = state.snake[0];
  let newHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  // Wall collision (con invencibilidad: atraviesa y sale por el otro lado)
  const outOfBounds =
    newHead.x < 0 ||
    newHead.x >= state.gridSize ||
    newHead.y < 0 ||
    newHead.y >= state.gridSize;
  if (outOfBounds) {
    if (effects.invincible <= 0) {
      return { ...state, gameOver: true, powerup, effects };
    }
    newHead = {
      x: (newHead.x + state.gridSize) % state.gridSize,
      y: (newHead.y + state.gridSize) % state.gridSize,
    };
  }

  // Self collision (ignorada mientras dure la invencibilidad)
  if (effects.invincible <= 0 && state.snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
    return { ...state, gameOver: true, powerup, effects };
  }

  const newSnake = [newHead, ...state.snake];
  let newFood = state.food;
  let newScore = state.score;
  let newGridSize = state.gridSize;
  let pendingQuestion = null;
  let growthPending = state.growthPending ?? 0;

  // Recoger pickup: activa su efecto, o la trampa resta puntos al instante
  // (sin crecer ni preguntar)
  if (powerup && newHead.x === powerup.x && newHead.y === powerup.y) {
    if (powerup.type === 'trap') {
      newScore = Math.max(0, newScore - TRAP_SCORE_PENALTY);
    } else {
      effects[powerup.type] = POWERUP_DEFS[powerup.type].kind === 'buff'
        ? BUFF_EFFECT_TICKS : DEBUFF_EFFECT_TICKS;
    }
    powerup = null;
  }

  // Eat food?
  if (newHead.x === state.food.x && newHead.y === state.food.y) {
    // Grow by 1 (don't pop tail) — snake already has new head added
    const difficulty = getDifficultyForScore(state.score);
    const question = getRandomQuestion(state.category, difficulty, state.asked);
    const asked = new Set(state.asked);
    asked.add(question.q);
    pendingQuestion = { question, difficulty };
    newScore += 1; // +1 punto por comer
    newGridSize = getGridSize(newScore);
    // DON'T spawn new food yet - wait for answer

    return {
      ...state,
      gridSize: newGridSize,
      snake: newSnake,        // GROWN snake (tail NOT popped)
      food: null,             // hide food until question answered
      score: newScore,
      gameOver: false,
      pendingQuestion,
      asked,
      powerup,
      effects,
      growthPending,
      lastSteppedDir: state.direction,
    };
  } else if (growthPending > 0) {
    // Crecimiento pendiente por respuesta correcta: se conserva la cola
    // (un segmento por tick hasta agotar growthPending).
    growthPending -= 1;
  } else {
    // No growth: remove tail
    newSnake.pop();
  }

  return {
    ...state,
    gridSize: newGridSize,
    snake: newSnake,
    food: newFood,
    score: newScore,
    gameOver: false,
    pendingQuestion: null,
    powerup,
    effects,
    growthPending,
    lastSteppedDir: state.direction, // record the direction we just moved
  };
}

/**
 * Changes snake direction if not opposite to current AND not opposite to last stepped direction.
 * Also prevents 180-degree turns into the snake's neck.
 */
export function setDirection(state, newDir) {
  const oppositeToCurrent =
    state.direction.x + newDir.x === 0 && state.direction.y + newDir.y === 0;
  const oppositeToLastStepped =
    state.lastSteppedDir.x + newDir.x === 0 && state.lastSteppedDir.y + newDir.y === 0;
  
  // Prevent direct 180-degree reversal
  if (oppositeToCurrent || oppositeToLastStepped) return state;

  // Prevent moving into neck (if snake has body)
  if (state.snake.length > 1) {
    const head = state.snake[0];
    const neck = state.snake[1];
    if (head.x + newDir.x === neck.x && head.y + newDir.y === neck.y) return state;
  }

  return { ...state, direction: newDir };
}

/**
 * Resolve a pending question: award points (or not) and spawn new food.
 * Preserves the grown snake.
 */
export function answerQuestion(state, isCorrect, rand = Math.random) {
  if (!state.pendingQuestion) return state;

  const { difficulty } = state.pendingQuestion;
  const points = getPointsForDifficulty(difficulty);
  const newScore = Math.max(0, state.score + (isCorrect ? points : -points));
  // Keep arena from shrinking below current size so the snake cannot end up outside walls
  const newGridSize = Math.max(state.gridSize, getGridSize(newScore));

  // Spawn new food at new grid size (now that question is answered),
  // evitando la celda del powerup si hay uno en la arena
  const occupied = state.powerup ? [...state.snake, state.powerup] : state.snake;
  const newFood = spawnFood(newGridSize, occupied);

  // Respuesta incorrecta: además de restar puntos, aplica un debuff aleatorio
  // (inverse o doubletap) durante DEBUFF_EFFECT_TICKS.
  const effects = { speed: 0, invincible: 0, inverse: 0, doubletap: 0, ...(state.effects ?? {}) };
  let debuffApplied = null;
  if (!isCorrect) {
    debuffApplied = DEBUFF_TYPES[Math.floor(rand() * DEBUFF_TYPES.length)];
    effects[debuffApplied] = DEBUFF_EFFECT_TICKS;
  }

  return {
    ...state,
    gridSize: newGridSize,
    food: newFood,           // NEW FOOD APPEARS HERE after answer
    score: newScore,
    pendingQuestion: null,
    gameOver: state.gameOver,
    effects,
    debuffApplied,
    // Correcta: la serpiente crece `points` segmentos (1 por tick) y se
    // acumula un acierto para acelerar ligeramente el juego.
    growthPending: (state.growthPending ?? 0) + (isCorrect ? points : 0),
    correctAnswers: (state.correctAnswers ?? 0) + (isCorrect ? 1 : 0),
  };
}

// Re-export helpers for client
export { getDifficultyForScore, getPointsForDifficulty, getRandomQuestion, checkAnswer };
