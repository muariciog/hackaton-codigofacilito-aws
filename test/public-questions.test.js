import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, getRandomQuestion, checkAnswer, getDifficultyForScore, CATEGORIES } from '../public/questions.js';
import { createGame, stepGame, answerQuestion } from '../public/snake-core.js';

describe('Multiple-choice questions & scoring', () => {
  it('provides exactly 120 questions per category (40 per difficulty × 3)', () => {
    const expectedCategories = ['aws', 'history', 'science', 'geography', 'general'];
    for (const catId of expectedCategories) {
      assert.ok(QUESTIONS[catId], `Category ${catId} should exist`);
      const total = (QUESTIONS[catId].easy?.length ?? 0) + (QUESTIONS[catId].medium?.length ?? 0) + (QUESTIONS[catId].hard?.length ?? 0);
      assert.equal(total, 120, `Category ${catId} should have 120 questions total (40 per difficulty)`);
      const allTexts = [];
      for (const diff of ['easy', 'medium', 'hard']) {
        const list = QUESTIONS[catId][diff];
        assert.equal(list.length, 40, `${catId}.${diff} should have 40 questions`);
        for (const item of list) {
          assert.equal(item.options.length, 4);
          assert.equal(new Set(item.options).size, 4);
          assert.ok(item.options.some(opt => checkAnswer(item, opt)), `Question missing valid answer: ${item.q}`);
          allTexts.push(item.q);
        }
        assert.equal(getRandomQuestion(catId, diff).options.length, 4);
      }
      assert.equal(new Set(allTexts).size, allTexts.length, `Category ${catId} has duplicated question texts`);
    }
  });

  it('getRandomQuestion never picks a text already in exclude', () => {
    const pool = QUESTIONS.aws.easy.map(i => i.q);
    const exclude = new Set(pool.slice(0, -1));
    for (let i = 0; i < 20; i++) {
      assert.equal(getRandomQuestion('aws', 'easy', exclude).q, pool.at(-1));
    }
  });

  it('las opciones nunca se sirven en el orden original del banco', () => {
    for (const cat of CATEGORIES.map(c => c.id)) {
      const bank = Object.values(QUESTIONS[cat]).flat();
      const byQ = new Map(bank.map(i => [i.q, i.options]));
      for (let i = 0; i < 30; i++) {
        const q = getRandomQuestion(cat, 'easy');
        const original = byQ.get(q.q);
        assert.ok(original);
        // mismo conjunto de opciones pero orden distinto al del banco
        assert.deepEqual([...q.options].sort(), [...original].sort());
        assert.notDeepEqual(q.options, original);
      }
    }
  });

  it('getRandomQuestion pulls from other difficulties before repeating', () => {
    // Con todo 'easy' excluido, responde con preguntas NO excluidas de otras dificultades
    const exclude = new Set(QUESTIONS.general.easy.map(i => i.q));
    const q = getRandomQuestion('general', 'easy', exclude);
    assert.ok(q);
    assert.equal(exclude.has(q.q), false);
    // Con TODA la categoría excluida, hace fallback al pool completo (puede repetir)
    const all = new Set(Object.values(QUESTIONS.history).flat().map(i => i.q));
    const q2 = getRandomQuestion('history', 'hard', all);
    assert.ok(all.has(q2.q));
  });

  it('stepGame records asked questions so they are not repeated in a game', () => {
    const start = {
      ...createGame(5),
      snake: [{ x: 5, y: 5 }],
      direction: { x: 1, y: 0 },
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 6, y: 5 },
    };
    const ate = stepGame(start);
    assert.ok(ate.asked instanceof Set);
    assert.ok(ate.asked.has(ate.pendingQuestion.question.q));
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
      lastSteppedDir: { x: 1, y: 0 },
      food: { x: 6, y: 5 },
    };
    const ate = stepGame(start);
    assert.ok(ate.pendingQuestion);
    assert.equal(ate.pendingQuestion.question.options.length, 4);

    // stepGame adds +1 for eating, then answerQuestion adds/subtracts difficulty points
    // Eating at score 5 -> score 6, then:
    // Easy: +1 or -1 -> 7 or 5
    assert.equal(answerQuestion(ate, true).score, 7);
    assert.equal(answerQuestion(ate, false).score, 5);
  });

  it('clamps score at 0 and does not shrink expanded arena below current size', () => {
    const zero = { ...createGame(0), pendingQuestion: { question: QUESTIONS.general.easy[0], difficulty: 'easy' } };
    assert.equal(answerQuestion(zero, false).score, 0);

    const expanded = { ...createGame(11), pendingQuestion: { question: QUESTIONS.general.medium[0], difficulty: 'medium' } };
    const penalized = answerQuestion(expanded, false);
    assert.equal(penalized.score, 8);
    assert.equal(penalized.gridSize, 24);
  });
});
