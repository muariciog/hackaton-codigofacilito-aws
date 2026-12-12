import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, getRandomQuestion, checkAnswer, getDifficultyForScore } from '../public/questions.js';
import { createGame, stepGame, answerQuestion } from '../public/snake-core.js';

describe('Multiple-choice questions & scoring', () => {
  it('provides exactly 100 unique questions per difficulty level with 4 valid options each', () => {
    for (const [diff, list] of Object.entries(QUESTIONS)) {
      assert.equal(list.length, 100, `Level ${diff} should have 100 questions`);
      for (const item of list) {
        assert.equal(item.options.length, 4);
        assert.equal(new Set(item.options).size, 4);
        assert.ok(item.options.some(opt => checkAnswer(item, opt)));
      }
      assert.equal(getRandomQuestion(diff).options.length, 4);
    }
  });

  it('selects difficulty according to score tiers', () => {
    assert.equal(getDifficultyForScore(0), 'easy');
    assert.equal(getDifficultyForScore(10), 'easy');

    // 11-20: mix easy / medium
    assert.equal(getDifficultyForScore(15, () => 0.1), 'easy');
    assert.equal(getDifficultyForScore(15, () => 0.9), 'medium');

    assert.equal(getDifficultyForScore(25), 'medium');
    assert.equal(getDifficultyForScore(30), 'medium');

    // 31-40: mix medium / hard
    assert.equal(getDifficultyForScore(35, () => 0.1), 'medium');
    assert.equal(getDifficultyForScore(35, () => 0.9), 'hard');

    assert.equal(getDifficultyForScore(41), 'hard');
    assert.equal(getDifficultyForScore(100), 'hard');
  });

  it('triggers pendingQuestion on food collision and adds or subtracts points', () => {
    const start = {
      ...createGame(5),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      food: { x: 6, y: 5 },
    };
    const ate = stepGame(start);
    assert.ok(ate.pendingQuestion);
    assert.equal(ate.pendingQuestion.question.options.length, 4);

    assert.equal(answerQuestion(ate, true).score, 6);
    assert.equal(answerQuestion(ate, false).score, 4);
  });

  it('clamps score at 0 and does not shrink expanded arena below current size', () => {
    const zero = { ...createGame(0), pendingQuestion: { question: QUESTIONS.easy[0], difficulty: 'easy' } };
    assert.equal(answerQuestion(zero, false).score, 0);

    const expanded = { ...createGame(11), pendingQuestion: { question: QUESTIONS.medium[0], difficulty: 'medium' } };
    const penalized = answerQuestion(expanded, false);
    assert.equal(penalized.score, 8);
    assert.equal(penalized.gridSize, 24);
  });
});
