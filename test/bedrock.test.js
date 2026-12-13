import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuestions } from '../src/bedrock.js';

const VALID = [
  { difficulty: 'easy', q: '¿Color del cielo?', a: 'Azul', options: ['Azul', 'Rojo', 'Verde', 'Gris'] },
  { difficulty: 'medium', q: '¿Capital de Francia?', a: 'París', options: ['Lyon', 'París', 'Niza', 'Lille'] },
  { difficulty: 'hard', q: '¿Año de la Revolución Francesa?', a: '1789', options: ['1776', '1789', '1804', '1815'] },
];

describe('parseQuestions (Bedrock)', () => {
  it('extrae el array JSON aunque venga con texto alrededor o markdown', () => {
    const text = 'Aquí están tus preguntas:\n```json\n' + JSON.stringify(VALID) + '\n```';
    const out = parseQuestions(text);
    assert.equal(out.easy.length, 1);
    assert.equal(out.medium.length, 1);
    assert.equal(out.hard.length, 1);
    assert.deepEqual(out.easy[0], { q: VALID[0].q, a: 'Azul', options: VALID[0].options });
  });

  it('lanza error si la respuesta no contiene JSON', () => {
    assert.throws(() => parseQuestions('No puedo generar eso.'));
  });

  it('descarta items inválidos: sin 4 opciones, opciones repetidas o duplicados', () => {
    const bad = [
      { difficulty: 'easy', q: 'Corta', a: 'x', options: ['x', 'y'] },           // 2 opciones
      { difficulty: 'easy', q: 'Repetida', a: 'x', options: ['x', 'x', 'y', 'z'] }, // opciones duplicadas
      VALID[0], VALID[0],                                                       // pregunta duplicada
    ];
    const out = parseQuestions(JSON.stringify(bad));
    assert.equal(out.easy.length, 1);
  });

  it('descarta items donde "a" no es una de las opciones (salvo dif. de mayúsculas)', () => {
    const items = [
      { difficulty: 'easy', q: 'OK', a: 'azul', options: ['Azul', 'Rojo', 'Verde', 'Gris'] },
      { difficulty: 'easy', q: 'Mal', a: 'Morado', options: ['Azul', 'Rojo', 'Verde', 'Gris'] },
    ];
    const out = parseQuestions(JSON.stringify(items));
    assert.equal(out.easy.length, 1);
    assert.equal(out.easy[0].a, 'Azul'); // normalizada al texto exacto de la opción
  });

  it('descarta items con difficulty inválida (no sesga la distribución)', () => {
    const items = [
      { difficulty: 'extreme', q: 'X', a: 'a', options: ['a', 'b', 'c', 'd'] },
      { difficulty: 'HARD', q: 'Y', a: 'a', options: ['a', 'b', 'c', 'd'] }, // mayúsculas: se normaliza
    ];
    const out = parseQuestions(JSON.stringify(items));
    assert.equal(out.easy.length, 0);
    assert.equal(out.hard.length, 1);
  });
});
