import assert from 'node:assert/strict';
import test from 'node:test';
import { PARADAS, PARADAS_EM_PE, arruma, indice, leMarcos, paradaEmPe, tempoDaRolagem, tempoPreso } from '../src/cidade/rota.ts';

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

test('as paradas têm nome único nas duas rotas, e a abertura usa as mesmas duas primeiras', () => {
  for (const l of [PARADAS, PARADAS_EM_PE]) {
    assert.equal(new Set(l.map((p) => p.nome)).size, l.length);
    assert.deepEqual(l.slice(0, 2).map((p) => p.nome), ['chegada', 'inicio']);
  }
});

test('em pé, toda parada da página tem a sua cena, e o assunto fica acima do texto', () => {
  for (const [marcos, nome] of [['roma1@0.9 roma2@fim', 'roma'], ['estudos@0.75', 'estudos'], ['quadra@0', 'quadra'], ['ceu@fim', 'ceu']])
    assert.equal(PARADAS_EM_PE[paradaEmPe(marcos)].nome, nome);
  assert.throws(() => paradaEmPe('padaria@0'), /padaria/);
  for (const p of PARADAS_EM_PE) assert.ok((p.desvio?.[1] ?? 0) > 0, `${p.nome} deixa a metade de baixo para o texto`);
});

test('quem chega por uma moldura tem por onde sair dela', () => {
  PARADAS_EM_PE.forEach((c, i) => {
    if (c.porta) assert.ok(PARADAS_EM_PE[i + 1]?.entra, `${c.nome} entra em "${c.porta}" e não sai`);
    assert.ok(!(c.porta && c.via), `${c.nome} tem moldura e voo livre`);
  });
});

test('em pé, a câmera fica parada no descanso e só voa no meio do gesto', () => {
  const l = [{ t: 1, y: 0 }, { t: 2, y: 1000 }, { t: 3, y: 1700 }], t = (y: number) => tempoPreso(y, l);
  assert.equal(t(0), 1);
  assert.equal(t(100), 1);
  assert.equal(t(1000), 2);
  assert.equal(t(930), 2);
  assert.ok(Math.abs(t(500) - 1.5) < 0.001);
  assert.equal(t(5000), 3);
  for (let y = 0, antes = 0; y < 1800; y += 5) { assert.ok(t(y) >= antes); antes = t(y); }
});
