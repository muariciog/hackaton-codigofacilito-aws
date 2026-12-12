import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getGridSize, createGame, stepGame, setDirection } from '../public/snake-core.js';

describe('Snake Core Logic & Arena Progression', () => {
  it('determines correct grid size based on score thresholds', () => {
    assert.equal(getGridSize(0), 16);
    assert.equal(getGridSize(5), 16);
    assert.equal(getGridSize(9), 16);
    assert.equal(getGridSize(10), 24);
    assert.equal(getGridSize(15), 24);
    assert.equal(getGridSize(19), 24);
    assert.equal(getGridSize(20), 32);
    assert.equal(getGridSize(25), 32);
    assert.equal(getGridSize(29), 32);
    assert.equal(getGridSize(30), 40);
    assert.equal(getGridSize(35), 40);
    assert.equal(getGridSize(39), 40);
    assert.equal(getGridSize(40), 48);
    assert.equal(getGridSize(45), 48);
    assert.equal(getGridSize(49), 48);
    assert.equal(getGridSize(50), 64);
    assert.equal(getGridSize(100), 64);
  });

  it('creates an initial game state with 16x16 arena', () => {
    const game = createGame();
    assert.equal(game.gridSize, 16);
    assert.equal(game.score, 0);
    assert.equal(game.gameOver, false);
    assert.ok(game.snake.length >= 1);
    assert.ok(game.food.x >= 0 && game.food.x < 16);
    assert.ok(game.food.y >= 0 && game.food.y < 16);
  });

  it('moves snake forward on step', () => {
    const initial = {
      gridSize: 16,
      snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      score: 0,
      gameOver: false,
    };
    const next = stepGame(initial);
    assert.deepEqual(next.snake[0], { x: 6, y: 5 });
    assert.equal(next.snake.length, 2);
    assert.equal(next.gameOver, false);
  });

  it('handles wall collisions', () => {
    const atWall = {
      gridSize: 16,
      snake: [{ x: 15, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      score: 0,
      gameOver: false,
    };
    const next = stepGame(atWall);
    assert.equal(next.gameOver, true);
  });

  it('expands arena when score reaches threshold after eating food', () => {
    const beforeThreshold = {
      gridSize: 16,
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 6, y: 5 }, // snake will eat food
      score: 9,
      gameOver: false,
    };
    // Eating food awards 1 point -> new score 10 -> grid expands to 24
    const next = stepGame(beforeThreshold);
    assert.equal(next.score, 10);
    assert.equal(next.gridSize, 24);
    assert.equal(next.snake.length, 2);
  });

  it('prevents 180-degree turn causing self-collision', () => {
    const s = createGame(0);
    // Move right, then try to move left in same tick
    let state = s;
    state = setDirection(state, { x: -1, y: 0 }); // opposite to current (1,0)
    assert.deepEqual(state.direction, { x: 1, y: 0 }); // should be ignored

    // Step once to move right
    state = stepGame(state);
    // Now try rapid left after moving right (same tick logic)
    state = setDirection(state, { x: -1, y: 0 }); // opposite to lastSteppedDir (1,0)
    assert.deepEqual(state.direction, { x: 1, y: 0 }); // should be ignored
  });

  it('prevents neck collision when rapid turning', () => {
    // Snake: head at (5,5), neck at (5,6) - moving UP
    const s = {
      gridSize: 16,
      snake: [{ x: 5, y: 5 }, { x: 5, y: 6 }],
      direction: { x: 0, y: -1 },
      lastSteppedDir: { x: 0, y: -1 },
      food: { x: 10, y: 10 },
      score: 0,
      gameOver: false,
    };
    // Press RIGHT (valid perpendicular)
    let state = setDirection(s, { x: 1, y: 0 });
    assert.deepEqual(state.direction, { x: 1, y: 0 });
    // Immediately press DOWN in same logical tick (should be blocked: opposite to lastSteppedDir UP)
    state = setDirection(state, { x: 0, y: 1 });
    assert.deepEqual(state.direction, { x: 1, y: 0 }); // still RIGHT
  });
});
