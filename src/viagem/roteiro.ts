// Traduz a rolagem e a simulação no que a forja deve mostrar.
// "s" é a posição na viagem em alturas de tela: -1 com o topo da página à vista,
// 0 quando a seção encosta no alto da janela.
import { ETAPAS, TEMPO, type Simulacao } from './simulacao.ts';

export const limita = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
export const suave = (a: number, b: number, x: number) => {
  const t = limita((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** A câmera chega à vista geral e os controles entram. */
export const SABOTAGEM = 2.9;
export const SAIDA = 3.9;
export const FIM = 4.6;
/** Altura da seção, em telas. */
export const ALTURA = 5.6;

export type Lugar =
  | { onde: 'entrada' | 'esteira' | 'devolve'; t: number }
  | { onde: 'nicho'; i: number }
  | { onde: 'bigorna'; i: number }
  | { onde: 'saida'; t: number; i: number };

export interface Peca {
  id: string;
  lugar: Lugar;
  marcas: number;
  carimbada: boolean;
  fim: 'concluida' | 'desconhecida' | null;
  /** Pedido do visitante, e não do movimento de fundo. */
  sua: boolean;
}

export interface Braco {
  estado: 'livre' | 'trabalhando' | 'travado';
  /** 1 com o martelo no alto, 0 encostado na peça. */
  martelo: number;
  geracao: number;
  recusado: boolean;
}

export interface Quadro {
  pecas: Peca[];
  /** 0 com a prensa no alto, 1 carimbando. */
  prensa: number;
  filaLigada: boolean;
  bracos: Braco[];
}

export const posicaoDaRolagem = (rolagem: number, topo: number, tela: number) => (rolagem - topo) / tela;

/**
 * Buraco por onde a cidade aparece sobre Belo Horizonte, na abertura do site.
 * "inicio" é a distância da câmera no começo e "foco" a lente; o raio sai em meias alturas de tela.
 */
export function recorteEm(m: number, inicio: number, foco: number) {
  const distancia = Math.exp(mistura(Math.log(inicio), Math.log(0.07), m));
  const buraco = 0.105 * suave(0.08, 0.4, m);
  return { distancia, buraco, raio: (buraco / distancia) * foco };
}

export const veuDeSaida = (s: number) => suave(FIM - 0.22, FIM - 0.04, s);

const LEGENDAS: [number, number][] = [
  [0.66, 1.12],
  [1.18, 1.66],
  [1.72, 2.2],
  [2.26, 2.74],
  [SABOTAGEM - 0.06, SAIDA + 0.02],
];
/** Qual texto está na tela: 0 a 3 para as estações, 4 para a sabotagem, -1 para nenhum. */
export const legendaEm = (s: number) => LEGENDAS.findIndex(([a, b]) => s >= a && s <= b);

// Sobe devagar, cai de uma vez e quica um pouco.
function marteloEm(k: number) {
  if (k < 0.18) return 0.22 * Math.sin((k / 0.18) * Math.PI);
  return k < 0.82 ? suave(0.18, 0.82, k) : 1 - ((k - 0.82) / 0.18) ** 2;
}

const SUA = 'visitante';

/** O pedido do visitante durante a viagem, preso à rolagem. */
export function quadroDaViagem(s: number): Quadro {
  const parado: Braco = { estado: 'livre', martelo: 0.55, geracao: 0, recusado: false };
  const q: Quadro = { pecas: [], prensa: 0, filaLigada: true, bracos: [{ ...parado }, { ...parado }] };
  let lugar: Lugar | null = null;
  let marcas = 0;
  if (s < 1.16) lugar = { onde: 'entrada', t: suave(0.42, 0.98, s) };
  else if (s < 1.68) lugar = { onde: 'nicho', i: 4 };
  else if (s < 2.22) lugar = { onde: 'esteira', t: limita((s - 1.7) / 0.48) };
  else if (s < 2.78) {
    lugar = { onde: 'bigorna', i: 1 };
    const golpes = limita((s - 2.28) / 0.46) * ETAPAS;
    marcas = Math.min(ETAPAS, Math.floor(golpes + 1e-6));
    q.bracos[1] = { estado: 'trabalhando', martelo: marcas === ETAPAS ? 0.4 : marteloEm(golpes % 1), geracao: 1, recusado: false };
  } else if (s < 3.05) {
    lugar = { onde: 'saida', i: 1, t: suave(2.78, 3.02, s) };
    marcas = ETAPAS;
  }
  q.prensa = suave(0.99, 1.04, s) * (1 - suave(1.07, 1.15, s));
  if (lugar) q.pecas.push({ id: SUA, lugar, marcas, carimbada: s > 1.03, fim: marcas === ETAPAS ? 'concluida' : null, sua: true });
  return q;
}

export function quadroDaSimulacao(sim: Simulacao): Quadro {
  const pecas: Peca[] = [];
  let prensa = 0;
  const base = { marcas: 0, carimbada: false, fim: null } as const;
  for (const c of sim.chegadas) {
    pecas.push({ ...base, id: c.id, lugar: { onde: 'entrada', t: limita(c.t / (TEMPO.chegada * 0.86)) }, sua: !c.auto });
    prensa = Math.max(prensa, suave(0.9, 0.99, c.t / TEMPO.chegada));
  }
  for (const d of sim.devolvidas) {
    pecas.push({ ...base, id: d.id, lugar: { onde: 'devolve', t: d.t / TEMPO.devolve }, sua: !d.auto });
    prensa = Math.max(prensa, 1 - suave(0.08, 0.4, d.t));
  }
  for (const e of sim.execucoes) {
    const fim = e.estado === 'concluida' || e.estado === 'desconhecida' ? e.estado : null;
    const lugar: Lugar =
      e.estado === 'outbox' ? { onde: 'nicho', i: e.nicho }
      : e.estado === 'fila' ? { onde: 'esteira', t: e.t }
      : fim ? { onde: 'saida', i: e.worker, t: suave(0.15, 1, e.t / TEMPO.saida) }
      : { onde: 'bigorna', i: e.worker };
    pecas.push({ id: e.peca, lugar, marcas: e.etapa, carimbada: true, fim, sua: !e.auto });
    if (e.estado === 'outbox' && e.geracao === 0) prensa = Math.max(prensa, 1 - suave(0.08, 0.4, e.t));
  }
  return {
    pecas,
    prensa,
    filaLigada: sim.filaLigada,
    bracos: sim.workers.map((w) => ({
      estado: w.estado,
      martelo: w.estado === 'trabalhando' ? marteloEm(w.t / TEMPO.etapa) : w.estado === 'travado' ? 0.72 : 0.55,
      geracao: w.geracao,
      recusado: w.recusado > 0,
    })),
  };
}
