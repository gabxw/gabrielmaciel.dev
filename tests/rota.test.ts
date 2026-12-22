import assert from 'node:assert/strict';
import test from 'node:test';
import { PARADAS, arruma, emPe, indice, leMarcos, tempoDaRolagem } from '../src/cidade/rota.ts';

test('marco no alto e no pé do elemento', () => {
  assert.deepEqual(leMarcos('flow1@0 flow2@fim', 1000, 2000, 800), [{ t: indice('flow1'), y: 1000 }, { t: indice('flow2'), y: 2200 }]);
  assert.equal(leMarcos('estudos@0.75', 1000, 300, 800)[0].y, 400);
});

test('nome errado na página avisa em vez de sumir com a parada', () => {
  assert.throws(() => leMarcos('padaria@0', 0, 1, 1), /padaria/);
});

test('descer a página nunca faz a câmera voltar', () => {
  const m = arruma([{ t: 3, y: 900 }, { t: 1, y: -50 }, { t: 2, y: 1000 }, { t: 4, y: 9000 }], 2000);
  let antes = -1;
  for (let y = 0; y <= 2000; y += 10) {
    const t = tempoDaRolagem(y, m);
    assert.ok(t >= antes, `voltou em ${y}`);
    antes = t;
  }
  assert.equal(tempoDaRolagem(0, m), 1);
  assert.equal(tempoDaRolagem(99999, m), 4);
});

test('as paradas têm nome único e, em pé, a câmera recua sem trocar de assunto', () => {
  assert.equal(new Set(PARADAS.map((p) => p.nome)).size, PARADAS.length);
  for (const p of PARADAS) assert.ok(Math.abs(emPe(p).olhar[0] - p.olhar[0]) < 5, p.nome);
});
