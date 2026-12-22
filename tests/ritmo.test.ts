import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Perseguidor, Regulador, niveisDeNitidez } from '../src/cidade/ritmo.ts';

const voa = (p: Perseguidor, alvo: number, s: number, dt = 1 / 60, tempo = 0.6) => {
  const l: number[] = [];
  for (let t = 0; t < s; t += dt) l.push(p.anda(alvo, dt, tempo));
  return l;
};

test('o voo sai devagar, chega devagar e não passa do alvo', () => {
  const l = voa(new Perseguidor(3), 4, 4.5);
  const passo = l.map((x, i) => x - (i ? l[i - 1] : 3));
  const auge = passo.indexOf(Math.max(...passo));
  assert.ok(passo[0] < passo[auge] * 0.35, 'começa sem tranco');
  assert.ok(passo.every((d) => d >= 0), 'nunca volta');
  assert.ok(Math.max(...l) <= 4.0001);
  assert.equal(l.at(-1), 4);
});

test('o voo leva o mesmo tempo em 30 e em 60 quadros por segundo', () => {
  const chega = (dt: number) => voa(new Perseguidor(0), 1, 4, dt).findIndex((x) => x > 0.95) * dt;
  assert.ok(Math.abs(chega(1 / 60) - chega(1 / 30)) < 0.12);
  assert.ok(chega(1 / 60) > 1 && chega(1 / 60) < 1.8);
});

test('mudar de alvo no meio do voo não dá salto', () => {
  const p = new Perseguidor(0), a = voa(p, 1, 0.5).at(-1)!, b = p.anda(-1, 1 / 60, 0.6);
  assert.ok(Math.abs(b - a) < 0.05);
  assert.equal(voa(p, -1, 5).at(-1), -1);
});

test('a nitidez respeita a densidade da tela, o teto e o piso', () => {
  assert.deepEqual(niveisDeNitidez(3, 2.5, 1.25), [2.5, 2, 1.6, 1.28]);
  assert.deepEqual(niveisDeNitidez(1, 1.5, 0.6), [1, 0.8, 0.64]);
  assert.deepEqual(niveisDeNitidez(1, 2.5, 1.25), [1]);
});

const celular = () => new Regulador(niveisDeNitidez(3, 2.5, 1.25));
const roda = (r: Regulador, custo: (escala: number) => number, n = 900) => { for (let i = 0; i < n; i++) r.mede(custo(r.escala)); };

test('aparelho que acompanha fica na nitidez máxima', () => {
  const r = celular();
  roda(r, () => 1 / 60);
  assert.equal(r.escala, 2.5);
});

test('placa de vídeo lenta desce até acompanhar, em cerca de um segundo', () => {
  const r = celular();
  roda(r, (e) => (0.05 * e * e) / 6.25, 25);
  assert.equal(r.escala, 1.6);
  roda(r, (e) => (0.05 * e * e) / 6.25);
  assert.equal(r.escala, 1.6);
});

test('processador lento não perde nitidez à toa', () => {
  const r = celular();
  roda(r, () => 1 / 28, 60);
  assert.equal(r.escala, 2.5);
});

test('um engasgo isolado não baixa a resolução', () => {
  const r = celular();
  for (let i = 0; i < 900; i++) r.mede(i % 9 ? 1 / 60 : 0.2);
  assert.equal(r.escala, 2.5);
});
