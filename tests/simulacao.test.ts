import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ETAPAS, LIMITE, POST, Simulacao, TEMPO, type Evento } from '../src/viagem/simulacao.ts';

const tipos = (l: Evento[]) => l.map((e) => e.tipo);
/** Anda até a condição valer; falha se demorar demais. */
function ate(sim: Simulacao, condicao: () => boolean, limite = 60) {
  for (let t = 0; t < limite; t += 0.05) {
    if (condicao()) return;
    sim.passo(0.05);
  }
  assert.fail('a condição não aconteceu no tempo esperado');
}
const trabalhandoNa = (sim: Simulacao, etapa: number) => () => sim.workers.some((w) => w.estado === 'trabalhando' && w.exec!.etapa === etapa && w.t > 0.3);

test('caminho normal: aceita, executa as etapas e conclui uma vez', () => {
  const sim = new Simulacao();
  sim.enviar();
  sim.passo(30);
  const ev = sim.drena();
  assert.deepEqual(tipos(ev), ['aceito', 'concluida']);
  assert.deepEqual(sim.contas, { aceitos: 1, concluidos: 1, desconhecidos: 0, repetidos: 0, posts: 1 });
});

test('fila fora do ar: a API aceita, o pedido espera na outbox e sai em ordem quando ela volta', () => {
  const sim = new Simulacao();
  sim.alternaFila();
  const chaves = [sim.enviar(), sim.enviar(), sim.enviar()];
  sim.passo(20);
  assert.equal(sim.contas.aceitos, 3);
  assert.deepEqual(sim.naOutbox().map((e) => e.chave), chaves);
  sim.drena();
  sim.alternaFila();
  sim.passo(60);
  const ev = sim.drena();
  assert.deepEqual(ev[0], { tipo: 'fila-voltou', esperando: 3 });
  assert.equal(sim.contas.concluidos, 3);
});

test('fila cai com peça na esteira: ela para e depois continua', () => {
  const sim = new Simulacao();
  sim.enviar();
  ate(sim, () => sim.execucoes[0]?.estado === 'fila' && sim.execucoes[0].t > 0.3);
  sim.alternaFila();
  const parada = sim.execucoes[0].t;
  sim.passo(10);
  assert.equal(sim.execucoes[0].t, parada);
  sim.alternaFila();
  sim.passo(30);
  assert.equal(sim.contas.concluidos, 1);
});

test('o mesmo pedido duas vezes ao mesmo tempo vira uma execução só', () => {
  const sim = new Simulacao();
  const chave = sim.enviar();
  assert.equal(sim.repetir(), chave);
  sim.passo(30);
  const ev = sim.drena();
  const aceito = ev.find((e) => e.tipo === 'aceito')!;
  const repetido = ev.find((e) => e.tipo === 'repetido')!;
  assert.equal('exec' in repetido && repetido.exec, 'exec' in aceito && aceito.exec);
  assert.equal(sim.contas.concluidos, 1);
  assert.equal(sim.contas.posts, 1);
});

test('repetir depois de concluído devolve a mesma execução', () => {
  const sim = new Simulacao();
  sim.enviar();
  sim.passo(40);
  sim.repetir();
  sim.passo(40);
  assert.deepEqual(sim.contas, { aceitos: 1, concluidos: 1, desconhecidos: 0, repetidos: 1, posts: 1 });
});

test('repetir sem pedido anterior manda um pedido novo', () => {
  const sim = new Simulacao();
  assert.ok(sim.repetir());
  sim.passo(30);
  assert.equal(sim.contas.aceitos, 1);
});

test('worker trava: outro retoma do checkpoint com geração maior e o antigo é recusado', () => {
  const sim = new Simulacao();
  sim.enviar();
  ate(sim, trabalhandoNa(sim, 1));
  const antigo = sim.workers.findIndex((w) => w.estado === 'trabalhando');
  assert.equal(sim.travaWorker(), 'travou');
  sim.drena();
  sim.passo(40);
  const ev = sim.drena();
  const retomada = ev.find((e) => e.tipo === 'retomada')!;
  assert.ok(retomada.tipo === 'retomada');
  assert.equal(retomada.etapa, 1);
  assert.equal(retomada.geracao, 2);
  assert.notEqual(retomada.worker, antigo);
  const recusado = ev.find((e) => e.tipo === 'recusado')!;
  assert.ok(recusado.tipo === 'recusado');
  assert.equal(recusado.worker, antigo);
  assert.equal(recusado.geracao, 1);
  assert.deepEqual(sim.contas, { aceitos: 1, concluidos: 1, desconhecidos: 0, repetidos: 0, posts: 1 });
  assert.equal(sim.workers[antigo].estado, 'livre');
});

test('worker trava no meio do POST: não reenvia e termina com resultado desconhecido', () => {
  const sim = new Simulacao();
  sim.enviar();
  ate(sim, trabalhandoNa(sim, POST));
  sim.travaWorker();
  sim.passo(40);
  assert.deepEqual(sim.contas, { aceitos: 1, concluidos: 0, desconhecidos: 1, repetidos: 0, posts: 1 });
  assert.ok(tipos(sim.drena()).includes('desconhecida'));
});

test('worker trava com a fila fora: a retomada espera a fila voltar', () => {
  const sim = new Simulacao();
  sim.enviar();
  ate(sim, trabalhandoNa(sim, 1));
  sim.travaWorker();
  sim.alternaFila();
  sim.passo(30);
  assert.equal(sim.naOutbox().length, 1);
  assert.ok(tipos(sim.drena()).includes('recusado'));
  sim.alternaFila();
  sim.passo(30);
  assert.equal(sim.contas.concluidos, 1);
});

test('travar sem ninguém trabalhando fica armado para o próximo pedido', () => {
  const sim = new Simulacao();
  assert.equal(sim.travaWorker(), 'armado');
  assert.equal(sim.travaWorker(), 'ja');
  sim.enviar();
  sim.passo(40);
  assert.ok(tipos(sim.drena()).includes('worker-travou'));
  assert.equal(sim.contas.aceitos, 1);
  assert.equal(sim.contas.concluidos + sim.contas.desconhecidos, 1);
});

test('só um worker trava por vez', () => {
  const sim = new Simulacao();
  sim.enviar();
  sim.enviar();
  ate(sim, () => sim.workers.every((w) => w.estado === 'trabalhando'));
  assert.equal(sim.travaWorker(), 'travou');
  assert.equal(sim.travaWorker(), 'ja');
  assert.equal(sim.workers.filter((w) => w.estado === 'travado').length, 1);
});

test('estante cheia: o excesso é recusado e nada aceito se perde', () => {
  const sim = new Simulacao();
  sim.alternaFila();
  for (let i = 0; i < LIMITE; i++) assert.ok(sim.enviar());
  assert.equal(sim.enviar(), null);
  assert.deepEqual(tipos(sim.drena()).at(-1), 'cheio');
  sim.passo(10);
  const nichos = sim.naOutbox().map((e) => e.nicho);
  assert.equal(new Set(nichos).size, LIMITE);
  sim.alternaFila();
  sim.passo(120);
  assert.equal(sim.contas.concluidos, LIMITE);
});

test('um passo longo dá no mesmo que muitos curtos', () => {
  const a = new Simulacao(), b = new Simulacao();
  for (const s of [a, b]) { s.enviar(); s.enviar(); }
  a.passo(12);
  for (let i = 0; i < 360; i++) b.passo(12 / 360);
  assert.deepEqual(a.contas, b.contas);
});

test('sabotagem ao acaso: nada se perde, nada roda duas vezes', () => {
  let semente = 7;
  const r = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  for (let rodada = 0; rodada < 60; rodada++) {
    const sim = new Simulacao();
    for (let i = 0; i < 200; i++) {
      const x = r();
      if (x < 0.12) sim.enviar();
      else if (x < 0.18) sim.repetir();
      else if (x < 0.22) sim.travaWorker();
      else if (x < 0.26) sim.alternaFila();
      sim.passo(r() * 0.8);
      const c = sim.contas;
      assert.equal(c.aceitos, sim.ativas().length + c.concluidos + c.desconhecidos);
      for (const e of sim.execucoes) {
        assert.ok(e.posts <= 1, 'o POST saiu mais de uma vez');
        assert.ok(e.etapa >= 0 && e.etapa <= ETAPAS);
      }
    }
    if (!sim.filaLigada) sim.alternaFila();
    sim.passo(200);
    assert.equal(sim.ativas().length, 0);
    assert.equal(sim.contas.aceitos, sim.contas.concluidos + sim.contas.desconhecidos);
  }
});

test('o worker travado acorda só depois de a posse vencer', () => {
  assert.ok(TEMPO.trava > TEMPO.posse);
});

test('depois da recusa o worker respira antes de pegar outro pedido', () => {
  const sim = new Simulacao();
  sim.enviar();
  ate(sim, trabalhandoNa(sim, 1));
  const antigo = sim.workers.findIndex((w) => w.estado === 'trabalhando');
  sim.travaWorker();
  ate(sim, () => sim.workers[antigo].estado === 'livre');
  assert.ok(sim.workers[antigo].recusado > 0);
  sim.passo(TEMPO.recusa + 0.1);
  assert.equal(sim.workers[antigo].recusado, 0);
});

test('a chave do pedido segue o idioma da página', () => {
  assert.match(new Simulacao('order').enviar()!, /^order-\d+$/);
  assert.match(new Simulacao().enviar()!, /^pedido-\d+$/);
});
