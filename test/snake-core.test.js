import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getGridSize, createGame, stepGame } from '../snake-core.js';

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
      food: { x: 6, y: 5 }, // snake will eat food
      score: 5,
      gameOver: false,
    };
    // Eating food awards 10 points -> new score 15 -> grid expands to 24
    const next = stepGame(beforeThreshold, 10);
    assert.equal(next.score, 15);
    assert.equal(next.gridSize, 24);
    assert.equal(next.snake.length, 2);
  });
});
