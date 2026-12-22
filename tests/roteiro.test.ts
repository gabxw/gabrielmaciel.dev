import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALTURA, FIM, SABOTAGEM, legendaEm, posicaoDaRolagem, quadroDaSimulacao, quadroDaViagem, recorteEm, veuDeSaida } from '../src/viagem/roteiro.ts';
import { Simulacao } from '../src/viagem/simulacao.ts';

const faixa = (a: number, b: number, n = 200) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

test('a rolagem vira posição na viagem, medida em alturas de tela', () => {
  assert.equal(posicaoDaRolagem(0, 900, 900), -1);
  assert.equal(posicaoDaRolagem(900, 900, 900), 0);
  assert.equal(posicaoDaRolagem(1800, 900, 900), 1);
  assert.ok(ALTURA - 1 >= FIM, 'a seção acaba antes da viagem');
});

test('no fim do mergulho o recorte cobre a tela, até em monitor ultralargo', () => {
  const foco = 1 / Math.tan((20 * Math.PI) / 180);
  const { raio } = recorteEm(1, 6, foco);
  for (const aspecto of [0.46, 1.78, 2.4, 3.56]) assert.ok(raio > Math.hypot(1, aspecto), `aspecto ${aspecto}`);
  assert.equal(recorteEm(0, 6, foco).raio, 0);
  let antes = 0;
  for (const m of faixa(0, 1)) { const r = recorteEm(m, 6, foco).raio; assert.ok(r >= antes - 1e-9); antes = r; }
});

test('o pedido do visitante passa por todas as estações, em ordem, com quatro marcas', () => {
  const ordem: string[] = [];
  let marcas = 0;
  for (const s of faixa(0.3, SABOTAGEM, 800)) {
    const [p] = quadroDaViagem(s).pecas;
    if (!p) continue;
    if (ordem.at(-1) !== p.lugar.onde) ordem.push(p.lugar.onde);
    assert.ok(p.marcas >= marcas);
    marcas = p.marcas;
  }
  assert.deepEqual(ordem, ['entrada', 'nicho', 'esteira', 'bigorna', 'saida']);
  assert.equal(marcas, 4);
});

test('uma legenda por vez, na ordem das estações', () => {
  const vistas: number[] = [];
  for (const s of faixa(0, FIM, 1200)) { const l = legendaEm(s); if (l >= 0 && vistas.at(-1) !== l) vistas.push(l); }
  assert.deepEqual(vistas, [0, 1, 2, 3, 4]);
  assert.equal(legendaEm(0), -1);
  assert.equal(legendaEm(FIM), -1);
  assert.equal(legendaEm(SABOTAGEM + 0.2), 4);
});

test('a saída termina com a tela toda na cor da página', () => {
  assert.equal(veuDeSaida(SABOTAGEM + 0.5), 0);
  assert.equal(veuDeSaida(FIM), 1);
});

test('a simulação vira quadro: peças nos lugares certos e máquinas no estado certo', () => {
  const sim = new Simulacao();
  sim.alternaFila();
  sim.enviar();
  sim.passo(0.7);
  let q = quadroDaSimulacao(sim);
  assert.equal(q.filaLigada, false);
  assert.equal(q.pecas[0].lugar.onde, 'entrada');
  sim.passo(3);
  q = quadroDaSimulacao(sim);
  assert.deepEqual(q.pecas[0].lugar, { onde: 'nicho', i: 0 });
  sim.alternaFila();
  while (!sim.workers.some((w) => w.estado === 'trabalhando')) sim.passo(0.1);
  q = quadroDaSimulacao(sim);
  assert.equal(q.pecas[0].lugar.onde, 'bigorna');
  sim.travaWorker();
  q = quadroDaSimulacao(sim);
  assert.equal(q.bracos.filter((b) => b.estado === 'travado').length, 1);
});

test('cada peça tem um nome só dela, do bocal até a saída', () => {
  const sim = new Simulacao();
  sim.enviar(); sim.repetir(); sim.enviar();
  for (let i = 0; i < 400; i++) {
    sim.passo(0.05);
    const ids = quadroDaSimulacao(sim).pecas.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('a peça que chega é a mesma que sai', () => {
  const sim = new Simulacao();
  sim.enviar();
  const ids = new Set<string>();
  for (let i = 0; i < 300; i++) { sim.passo(0.05); for (const p of quadroDaSimulacao(sim).pecas) ids.add(p.id); }
  assert.equal(ids.size, 1);
});
