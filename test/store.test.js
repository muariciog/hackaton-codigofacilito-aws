import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from '../src/store/memory.js';
import { scoreKey } from '../src/store/dynamo.js';
import { useDynamo } from '../src/store.js';

describe('Store en memoria', () => {
  let store;

  beforeEach(() => {
    store = createMemoryStore();
  });

  it('devuelve null para un usuario inexistente', async () => {
    assert.equal(await store.getUserBySub('nope'), null);
  });

  it('guarda y recupera un usuario por sub', async () => {
    const user = {
      sub: 'sub-1',
      email: 'a@b.c',
      username: 'alice',
      snakeColor: '#22c55e',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    await store.putUser(user);
    assert.deepEqual(await store.getUserBySub('sub-1'), user);
  });

  it('actualiza el color del usuario y devuelve false si no existe', async () => {
    await store.putUser({ sub: 'sub-1', username: 'alice', snakeColor: '#22c55e' });
    assert.equal(await store.updateColor('sub-1', '#ff00aa'), true);
    assert.equal((await store.getUserBySub('sub-1')).snakeColor, '#ff00aa');
    assert.equal(await store.updateColor('nope', '#ff00aa'), false);
  });

  it('ordena por score descendente, filtra por categoría y limita a 10', async () => {
    for (let i = 1; i <= 12; i++) {
      await store.addScore({
        score: i,
        category: i % 2 ? 'aws' : 'general',
        username: 'manyuser',
        snakeColor: '#22c55e',
        createdAt: `2026-01-01T00:00:${String(i).padStart(2, '0')}.000Z`,
      });
    }

    const all = await store.topScores('all', 10);
    assert.equal(all.length, 10);
    assert.equal(all[0].score, 12);
    assert.equal(all[9].score, 3);
    assert.equal(all[0].date, '2026-01-01T00:00:12.000Z');

    const aws = await store.topScores('aws', 10);
    assert.equal(aws.length, 6);
    assert(aws.every(r => r.category === 'aws'));
  });

  it('desempata puntajes iguales por createdAt descendente, como el SK de DynamoDB', async () => {
    await store.addScore({
      score: 5, category: 'aws', username: 'primero', snakeColor: '#111111',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    await store.addScore({
      score: 5, category: 'aws', username: 'segundo', snakeColor: '#222222',
      createdAt: '2026-01-01T00:00:01.000Z',
    });
    assert.deepEqual((await store.topScores('aws')).map(r => r.username), ['segundo', 'primero']);
  });

  it('devuelve el snapshot de username y snakeColor en el leaderboard', async () => {
    await store.addScore({
      score: 7,
      category: 'science',
      username: 'scoreuser',
      snakeColor: '#112233',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    assert.deepEqual(await store.topScores('all', 10), [{
      username: 'scoreuser',
      score: 7,
      category: 'science',
      snakeColor: '#112233',
      date: '2026-01-01T00:00:00.000Z',
    }]);
  });
});

describe('Selección de store por entorno', () => {
  it('usa memoria por defecto en local', () => {
    assert.equal(useDynamo({}), false);
  });

  it('respeta STORE explícito', () => {
    assert.equal(useDynamo({ STORE: 'dynamo' }), true);
    assert.equal(useDynamo({ STORE: 'memory', USERS_TABLE: 'u', SCORES_TABLE: 's' }), false);
  });

  it('usa DynamoDB en Lambda cuando están las tablas, aunque falte STORE', () => {
    assert.equal(useDynamo({ USERS_TABLE: 'u', SCORES_TABLE: 's' }), true);
  });
});

describe('Clave de orden de scores en DynamoDB', () => {
  it('rellena el score a 6 dígitos para que el orden lexicográfico sea numérico', () => {
    assert.equal(scoreKey(7, '2026-01-01T00:00:00.000Z', 'ana'), '000007#2026-01-01T00:00:00.000Z#ana');
    assert.equal(scoreKey(123456, '2026-01-01T00:00:00.000Z', 'ana'), '123456#2026-01-01T00:00:00.000Z#ana');
  });
});
