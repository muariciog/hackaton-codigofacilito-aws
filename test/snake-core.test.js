import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getGridSize, createGame, stepGame, setDirection, answerQuestion,
  POWERUP_TYPES, POWERUP_TTL_TICKS, DEBUFF_TTL_TICKS, TRAP_SCORE_PENALTY,
  BUFF_EFFECT_TICKS, DEBUFF_EFFECT_TICKS, DEBUFF_TYPES,
} from '../public/snake-core.js';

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

  it('spawns a powerup randomly on a free cell and lets it expire', () => {
    const start = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: null,
      effects: { speed: 0, invincible: 0 },
    };
    // rand()=0: 0 < SPAWN_CHANCE (spawnea), tipo index 0, posición (0,0) libre
    const withSpawn = stepGame(start, () => 0);
    assert.ok(withSpawn.powerup);
    assert.equal(withSpawn.powerup.type, POWERUP_TYPES[0]);
    assert.equal(withSpawn.powerup.ttl, POWERUP_TTL_TICKS);
    // Con ttl agotado desaparece al siguiente tick
    const expiring = { ...withSpawn, powerup: { ...withSpawn.powerup, ttl: 1 } };
    const gone = stepGame(expiring, () => 1); // rand=1: no respawn
    assert.equal(gone.powerup, null);
  });

  it('picking up a powerup activates its effect without growing or asking', () => {
    const start = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: { x: 6, y: 5, type: 'speed', ttl: 50 },
      effects: { speed: 0, invincible: 0 },
    };
    const next = stepGame(start, () => 1);
    assert.equal(next.powerup, null);
    assert.equal(next.effects.speed, BUFF_EFFECT_TICKS);
    assert.equal(next.pendingQuestion, null);
    assert.equal(next.snake.length, 2); // no crece
    // El efecto corre hacia abajo con cada tick
    const later = stepGame({ ...next, powerup: null }, () => 1);
    assert.equal(later.effects.speed, BUFF_EFFECT_TICKS - 1);
  });

  it('invincibility lets the snake wrap through walls instead of dying', () => {
    const atWall = {
      ...createGame(0),
      snake: [{ x: 15, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: null,
      effects: { speed: 0, invincible: 30 },
    };
    const next = stepGame(atWall, () => 1);
    assert.equal(next.gameOver, false);
    assert.deepEqual(next.snake[0], { x: 0, y: 5 }); // sale por el otro lado
    assert.equal(next.effects.invincible, 29);
  });

  it('invincibility ignores self collision and expires into normal rules', () => {
    // Cabeza en (5,5) con cuerpo en (6,5): mover a la derecha = auto-colisión
    const s = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 6 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: null,
      effects: { speed: 0, invincible: 0 },
    };
    assert.equal(stepGame(s, () => 1).gameOver, true); // sin efecto muere
    const alive = stepGame({ ...s, effects: { speed: 0, invincible: 10 } }, () => 1);
    assert.equal(alive.gameOver, false); // con escudo atraviesa
  });

  it('trap apple subtracts 5 points instantly without a timer', () => {
    const start = {
      ...createGame(0),
      score: 8,
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: { x: 6, y: 5, type: 'trap', ttl: 50 },
      effects: { speed: 0, invincible: 0, inverse: 0, doubletap: 0 },
    };
    const next = stepGame(start, () => 1);
    assert.equal(next.score, 8 - TRAP_SCORE_PENALTY);
    assert.equal(next.powerup, null);
    assert.equal(next.pendingQuestion, null);
    // El score nunca baja de 0
    const poor = stepGame({ ...start, score: 3 }, () => 1);
    assert.equal(poor.score, 0);
  });

  it('debuff pickups activate timed effects (inverse / doubletap)', () => {
    const base = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      effects: { speed: 0, invincible: 0, inverse: 0, doubletap: 0 },
    };
    const inv = stepGame({ ...base, powerup: { x: 6, y: 5, type: 'inverse', ttl: 50 } }, () => 1);
    assert.equal(inv.effects.inverse, DEBUFF_EFFECT_TICKS);
    assert.equal(inv.effects.doubletap, 0);
    const dt = stepGame({ ...base, powerup: { x: 6, y: 5, type: 'doubletap', ttl: 50 } }, () => 1);
    assert.equal(dt.effects.doubletap, DEBUFF_EFFECT_TICKS);
    assert.equal(dt.effects.inverse, 0);
  });

  it('weighted spawn can produce hazards as well as buffs', () => {
    const start = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: null,
      effects: { speed: 0, invincible: 0, inverse: 0, doubletap: 0 },
    };
    // rand secuencial: 0 → spawnea; 0.9 → roll 90 → 'trap' (pesos 72-100); posición (0,0)
    const vals = [0, 0.9, 0, 0];
    const withTrap = stepGame(start, () => vals.shift() ?? 0);
    assert.equal(withTrap.powerup?.type, 'trap');
  });

  it('correct answer grows the snake by as many segments as points earned', () => {
    // Pregunta media pendiente → +3 pts → growthPending 3 → crece 1 segmento/tick
    let state = {
      ...createGame(0),
      score: 25,
      snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      pendingQuestion: { question: { q: 'x', options: ['a'], a: 'a' }, difficulty: 'medium' },
    };
    const baseLen = state.snake.length;
    state = answerQuestion(state, true);
    assert.equal(state.growthPending, 3);
    assert.equal(state.correctAnswers, 1);
    state.food = { x: 0, y: 15 }; // comida lejos del camino para el test
    for (let i = 0; i < 3; i++) state = stepGame(state, () => 1);
    assert.equal(state.snake.length, baseLen + 3);
    assert.equal(state.growthPending, 0);
    state = stepGame(state, () => 1); // agotada la cola de crecimiento: ya no crece
    assert.equal(state.snake.length, baseLen + 3);
  });

  it('wrong answer adds no growth and does not count toward speed', () => {
    let state = {
      ...createGame(0),
      score: 5,
      pendingQuestion: { question: { q: 'x', options: ['a'], a: 'a' }, difficulty: 'easy' },
    };
    state = answerQuestion(state, false);
    assert.equal(state.growthPending, 0);
    assert.equal(state.correctAnswers, 0);
  });

  it('wrong answer applies a random debuff (inverse or doubletap)', () => {
    const base = {
      ...createGame(0),
      score: 5,
      pendingQuestion: { question: { q: 'x', options: ['a'], a: 'a' }, difficulty: 'easy' },
    };
    // rand → primer debuff ('inverse') / último ('doubletap')
    const inv = answerQuestion(base, false, () => 0);
    assert.equal(inv.debuffApplied, 'inverse');
    assert.equal(inv.effects.inverse, DEBUFF_EFFECT_TICKS);
    const dbl = answerQuestion(base, false, () => 0.99);
    assert.equal(dbl.debuffApplied, 'doubletap');
    assert.equal(dbl.effects.doubletap, DEBUFF_EFFECT_TICKS);
    // Respuesta correcta: sin debuff
    const ok = answerQuestion(base, true, () => 0);
    assert.equal(ok.debuffApplied, null);
    assert.equal(ok.effects.inverse, 0);
    assert.equal(ok.effects.doubletap, 0);
    // Solo hay debuffs en DEBUFF_TYPES
    assert.deepEqual(DEBUFF_TYPES.sort(), ['doubletap', 'inverse']);
  });

  it('debuff pickups live longer on screen than buffs', () => {
    // rand: 0 → spawnea; el roll de tipo decide buff vs debuff
    const base = {
      ...createGame(0),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 10, y: 10 },
      powerup: null,
      effects: { speed: 0, invincible: 0, inverse: 0, doubletap: 0 },
    };
    const buffVals = [0, 0, 0, 0];       // roll 0 → 'speed' (buff)
    const buff = stepGame(base, () => buffVals.shift() ?? 0);
    assert.equal(buff.powerup.ttl, POWERUP_TTL_TICKS);
    const debuffVals = [0, 0.5, 0, 0];   // roll 50 → 'doubletap' (debuff)
    const debuff = stepGame(base, () => debuffVals.shift() ?? 0);
    assert.equal(debuff.powerup.type, 'doubletap');
    assert.equal(debuff.powerup.ttl, DEBUFF_TTL_TICKS);
    assert(DEBUFF_TTL_TICKS > POWERUP_TTL_TICKS);
    assert(DEBUFF_EFFECT_TICKS > BUFF_EFFECT_TICKS);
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
