import assert from 'node:assert/strict';
import test from 'node:test';
import { PARADAS, PARADAS_EM_PE, arruma, indice, leMarcos, marcosPresos, tempoDaRolagem } from '../src/cidade/rota.ts';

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

test('em pé, a câmera segue o mesmo caminho e olha para o mesmo lugar', () => {
  for (const p of PARADAS_EM_PE) {
    const par = PARADAS.find((q) => q.nome === p.nome);
    if (par) assert.ok(Math.abs(par.olhar[0] - p.olhar[0]) < 5, p.nome);
    assert.ok((p.desvio?.[1] ?? 0) > 0, `${p.nome} deixa a metade de baixo para o texto`);
  }
});

test('paradas presas: a câmera para enquanto o cartão está à mostra e viaja só na troca', () => {
  const janela = 700, passo = 0.9 * janela;
  // Cada parada começa uma janela antes do fim da anterior.
  const l = arruma(['flow1@0 flow2@fim', 'lens1@0 lens2@fim', 'estudos'].slice(0, 2).flatMap((n, i) => marcosPresos(n, 1000 + i * passo, passo + janela, janela)), 99999);
  const t = (y: number) => tempoDaRolagem(y, l), f1 = indice('flow1', PARADAS_EM_PE);
  assert.equal(t(1000 + 0.22 * janela), f1);
  assert.equal(t(1000 + passo - 0.22 * janela), f1 + 1);
  assert.equal(t(1000 + passo), f1 + 1.5, 'na troca, a meio caminho');
  assert.equal(t(1000 + passo + 0.22 * janela), f1 + 2);
  // Parada de um nome só: câmera imóvel.
  const [a, b] = marcosPresos('estudos', 0, passo + janela, janela);
  assert.equal(a.t, b.t);
  assert.ok(b.y > a.y);
  assert.throws(() => marcosPresos('padaria', 0, 1, 1), /padaria/);
});
