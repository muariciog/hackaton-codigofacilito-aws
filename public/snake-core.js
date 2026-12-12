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
    pendingQuestion: null, // { question, difficulty, resolve }
    category,
  };
}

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
 * Advances the game by one tick.
 * Returns a new state object (immutability).
 * If snake eats food, sets pendingQuestion and pauses movement until answered.
 * Snake grows by 1 immediately when eating.
 */
export function stepGame(state) {
  if (state.gameOver) return { ...state };
  if (state.pendingQuestion) return { ...state }; // paused waiting for answer

  const head = state.snake[0];
  const newHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  // Wall collision
  if (
    newHead.x < 0 ||
    newHead.x >= state.gridSize ||
    newHead.y < 0 ||
    newHead.y >= state.gridSize
  ) {
    return { ...state, gameOver: true };
  }

  // Self collision
  if (state.snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
    return { ...state, gameOver: true };
  }

  const newSnake = [newHead, ...state.snake];
  let newFood = state.food;
  let newScore = state.score;
  let newGridSize = state.gridSize;
  let pendingQuestion = null;

  // Eat food?
  if (newHead.x === state.food.x && newHead.y === state.food.y) {
    // Grow by 1 (don't pop tail) — snake already has new head added
    const difficulty = getDifficultyForScore(state.score);
    const question = getRandomQuestion(state.category, difficulty);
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
      lastSteppedDir: state.direction,
    };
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
export function answerQuestion(state, isCorrect) {
  if (!state.pendingQuestion) return state;

  const { difficulty } = state.pendingQuestion;
  const points = getPointsForDifficulty(difficulty);
  const newScore = Math.max(0, state.score + (isCorrect ? points : -points));
  // Keep arena from shrinking below current size so the snake cannot end up outside walls
  const newGridSize = Math.max(state.gridSize, getGridSize(newScore));

  // Spawn new food at new grid size (now that question is answered)
  const newFood = spawnFood(newGridSize, state.snake);

  return {
    ...state,
    gridSize: newGridSize,
    food: newFood,           // NEW FOOD APPEARS HERE after answer
    score: newScore,
    pendingQuestion: null,
    gameOver: state.gameOver,
    // snake preserved as-is (already grown in stepGame)
  };
}

// Re-export helpers for client
export { getDifficultyForScore, getPointsForDifficulty, getRandomQuestion, checkAnswer };
