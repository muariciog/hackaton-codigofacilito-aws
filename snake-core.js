/**
 * Core Snake game logic: state management, step simulation, and arena progression.
 * Pure functions — no DOM or I/O.
 */

/**
 * Returns the grid size (number of cells per side) for a given score.
 * Starts at 16x16, increases every 10 points up to score 50 (max 64x64).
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
 */
export function createGame(score = 0) {
  const gridSize = getGridSize(score);
  return {
    gridSize,
    snake: [{ x: Math.floor(gridSize / 2), y: Math.floor(gridSize / 2) }],
    direction: { x: 1, y: 0 },
    food: spawnFood(gridSize, [{ x: Math.floor(gridSize / 2), y: Math.floor(gridSize / 2) }]),
    score,
    gameOver: false,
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
 * `pointsPerFood` (default 10) controls how many points eating food awards.
 * Returns a new state object (immutability).
 */
export function stepGame(state, pointsPerFood = 10) {
  if (state.gameOver) return { ...state };

  const head = state.snake[0];
  const newHead = {
    x: head.x + state.direction.x,
    y: head.y + state.direction.y,
  };

  // Wall collision (before growth)
  if (
    newHead.x < 0 ||
    newHead.x >= state.gridSize ||
    newHead.y < 0 ||
    newHead.y >= state.gridSize
  ) {
    return { ...state, gameOver: true };
  }

  // Self collision (before growth)
  if (state.snake.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
    return { ...state, gameOver: true };
  }

  const newSnake = [newHead, ...state.snake];
  let newFood = state.food;
  let newScore = state.score;
  let newGridSize = state.gridSize;

  // Eat food?
  if (newHead.x === state.food.x && newHead.y === state.food.y) {
    newScore += pointsPerFood;
    newGridSize = getGridSize(newScore);
    newFood = spawnFood(newGridSize, newSnake);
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
  };
}

/**
 * Changes snake direction if not opposite to current.
 */
export function setDirection(state, newDir) {
  const opposite =
    state.direction.x + newDir.x === 0 && state.direction.y + newDir.y === 0;
  if (opposite) return state;
  return { ...state, direction: newDir };
}
