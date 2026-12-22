// Amarra a página à câmera: cada marco da página é uma parada do trajeto.
// Sem DOM nem three, para poder ser testado.
import type { Chave } from '../viagem/motor';

export interface Parada extends Omit<Chave, 't'> {
  nome: string;
}

/** Trajeto no computador. "desvio" empurra a cena para o lado que o texto deixa livre. */
export const PARADAS: Parada[] = [
  { nome: 'chegada', p: [-74, 92, 58], olhar: [-42, 0, -8], fov: 50 },
  { nome: 'inicio', p: [-63, 17, 31], olhar: [-39, 12.6, -6], fov: 47, desvio: [0.36, -0.02] },
  { nome: 'sobre1', p: [-44, 11.2, 8.6], olhar: [-44, 10.75, -3], fov: 46, desvio: [-0.44, 0] },
  { nome: 'sobre2', p: [-45.3, 10.9, 2.6], olhar: [-44.2, 10.4, -5], fov: 50, desvio: [-0.46, 0] },
  { nome: 'roma1', p: [-31, 3, 15], olhar: [-23.6, 7, -3], fov: 52, desvio: [-0.4, 0] },
  { nome: 'roma2', p: [-25.4, 2.4, 7], olhar: [-24, 2.7, -4], fov: 50, desvio: [-0.42, 0] },
  { nome: 'spm1', p: [-10.4, 2.5, 8.4], olhar: [-9, 2.6, -3], fov: 48, desvio: [-0.4, 0] },
  { nome: 'spm2', p: [-8.6, 2.2, 6], olhar: [-8.8, 2.2, -3], fov: 48, desvio: [-0.42, 0] },
  { nome: 'eletrico1', p: [1.8, 2.4, 8.2], olhar: [3, 2.6, -3], fov: 48, desvio: [-0.4, 0] },
  { nome: 'eletrico2', p: [3.6, 2.2, 5.4], olhar: [3.2, 2.4, -3], fov: 48, desvio: [-0.42, 0] },
  { nome: 'estudos', p: [9.5, 4.4, 18], olhar: [18, 4.4, -4], fov: 50, desvio: [-0.3, 0] },
  { nome: 'quadra', p: [34, 7.4, 32], olhar: [38.6, 5, -3], fov: 48, desvio: [0, -0.36] },
  { nome: 'flow1', p: [21.4, 2.9, 9.4], olhar: [22, 2.6, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'flow2', p: [22, 2.3, 5], olhar: [22.3, 1.5, -3], fov: 50, desvio: [0.36, 0] },
  { nome: 'lens1', p: [32.4, 2.9, 9.4], olhar: [33, 2.6, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'lens2', p: [33.4, 3, 4], olhar: [33, 1.7, -3], fov: 50, desvio: [0.36, 0] },
  { nome: 'conta1', p: [43.4, 2.7, 9.4], olhar: [44, 2.5, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'conta2', p: [44.2, 2.3, 5.2], olhar: [43.95, 1.8, -3], fov: 50, desvio: [0.37, 0] },
  { nome: 'zap1', p: [54.4, 2.7, 9.4], olhar: [55, 2.5, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'zap2', p: [55.6, 2.2, 4.4], olhar: [54.9, 1.8, -3.4], fov: 50, desvio: [0.34, 0] },
  { nome: 'todos', p: [60, 8.5, 25], olhar: [44, 3.6, -3], fov: 50, desvio: [0.1, 0] },
  { nome: 'obra1', p: [69, 5.4, 19], olhar: [71.6, 7, -6], fov: 54, desvio: [0.36, 0] },
  { nome: 'obra2', p: [70.4, 3.8, 14], olhar: [71.4, 5.2, -6], fov: 52, desvio: [0.36, 0] },
  { nome: 'banca1', p: [86, 2.7, 8.4], olhar: [88, 1.95, -1.6], fov: 46, desvio: [0.38, 0] },
  { nome: 'banca2', p: [87.6, 2.2, 4.8], olhar: [88.1, 1.65, -1.6], fov: 46, desvio: [0.4, 0] },
  { nome: 'orelhao1', p: [97.8, 2.2, 6.6], olhar: [100.2, 2.3, -1.6], fov: 46, desvio: [0.36, 0] },
  { nome: 'orelhao2', p: [98.9, 2.2, 3.6], olhar: [100.3, 2.3, -2], fov: 48, desvio: [0.38, 0] },
  { nome: 'ceu', p: [104, 40, 62], olhar: [58, 6, -14], fov: 50, desvio: [0, 0.1] },
];

/** Janelas de rolagem que a câmera leva de uma parada presa até a outra. */
const VIAGEM = 0.44;

/** Na tela em pé o texto fica embaixo: o assunto sobe para o meio da metade livre. */
const ALTO: [number, number] = [0, 0.37];

/**
 * Trajeto na tela em pé. É outra lista, e não um ajuste da primeira: a tela estreita pede a câmera
 * de frente e mais longe, com a fachada inteira na largura.
 */
export const PARADAS_EM_PE: Parada[] = [
  { nome: 'chegada', p: [-74, 96, 66], olhar: [-42, 0, -8], fov: 56, desvio: [0, 0.2] },
  { nome: 'inicio', p: [-66, 20, 44], olhar: [-40, 13, -8], fov: 54, desvio: [0, 0.4] },
  { nome: 'sobre1', p: [-44, 11, 10.6], olhar: [-44, 10.8, -3], fov: 60, desvio: ALTO },
  { nome: 'sobre2', p: [-44.4, 10.9, 6.6], olhar: [-44, 10.6, -5], fov: 60, desvio: ALTO },
  { nome: 'roma1', p: [-26.4, 3.3, 14], olhar: [-24, 3.9, -3], fov: 64, desvio: [0, 0.42] },
  { nome: 'roma2', p: [-24.4, 3.1, 11.4], olhar: [-24, 3.6, -4], fov: 64, desvio: [0, 0.42] },
  { nome: 'spm1', p: [-10, 3, 13], olhar: [-9, 2.9, -3], fov: 62, desvio: ALTO },
  { nome: 'spm2', p: [-9, 2.7, 9.4], olhar: [-9, 2.5, -3], fov: 62, desvio: ALTO },
  { nome: 'eletrico1', p: [2, 3, 13], olhar: [3, 2.9, -3], fov: 62, desvio: ALTO },
  { nome: 'eletrico2', p: [3, 2.7, 9.4], olhar: [3, 2.5, -3], fov: 62, desvio: ALTO },
  { nome: 'estudos', p: [7, 9, 30], olhar: [20, 8, -6], fov: 58, desvio: ALTO },
  { nome: 'quadra1', p: [2, 10, 20], olhar: [36, 2.4, -7], fov: 64, desvio: [0, 0.31] },
  { nome: 'quadra2', p: [8.6, 13, 26.4], olhar: [38.4, 2.4, -6], fov: 68, desvio: [0, 0.3] },
  { nome: 'flow1', p: [21, 3.2, 13], olhar: [22, 3.5, -3], fov: 64, desvio: ALTO },
  { nome: 'flow2', p: [22.2, 2.8, 10], olhar: [22.2, 3.1, -3], fov: 64, desvio: ALTO },
  { nome: 'lens1', p: [32, 3.4, 13], olhar: [33, 3.5, -3], fov: 64, desvio: ALTO },
  { nome: 'lens2', p: [33.2, 3.2, 10], olhar: [33, 3, -3], fov: 64, desvio: ALTO },
  { nome: 'conta1', p: [43, 3.2, 13], olhar: [44, 3.5, -3], fov: 64, desvio: ALTO },
  { nome: 'conta2', p: [44.4, 2.9, 10.4], olhar: [44.1, 3.1, -3], fov: 64, desvio: ALTO },
  { nome: 'zap1', p: [54, 3.2, 13], olhar: [55, 3.5, -3], fov: 64, desvio: ALTO },
  { nome: 'zap2', p: [55.2, 2.9, 10], olhar: [55.1, 3.1, -3], fov: 64, desvio: ALTO },
  { nome: 'obra1', p: [70.4, 4.4, 20], olhar: [71.6, 6, -6], fov: 60, desvio: ALTO },
  { nome: 'obra2', p: [71.4, 4, 16], olhar: [71.6, 5, -6], fov: 60, desvio: ALTO },
  { nome: 'banca1', p: [87.2, 2.8, 9.8], olhar: [88, 2.5, -1.6], fov: 60, desvio: ALTO },
  { nome: 'banca2', p: [88.2, 2.5, 7.2], olhar: [88, 2.3, -1.6], fov: 60, desvio: ALTO },
  { nome: 'orelhao1', p: [98.6, 2.4, 9.4], olhar: [100.1, 2.2, -1.6], fov: 60, desvio: ALTO },
  { nome: 'orelhao2', p: [99.4, 2.3, 6.4], olhar: [100.1, 2.2, -1.6], fov: 60, desvio: ALTO },
  { nome: 'ceu', p: [108.6, 43.4, 69.6], olhar: [58, 6, -14], fov: 68, desvio: [0, 0.06] },
];

export const comTempo = (l: Parada[]): Chave[] => l.map(({ nome: _nome, ...c }, i) => ({ ...c, t: i }));
export const indice = (nome: string, lista = PARADAS) => lista.findIndex((p) => p.nome === nome);

export interface Marco {
  /** Índice da parada. */
  t: number;
  /** Rolagem, em pixels, em que a câmera está nela. */
  y: number;
}

/** "nome@0.3": o alto do elemento a 30% da janela. "nome@fim": o pé do elemento no pé da janela. */
export function leMarcos(texto: string, alto: number, altura: number, janela: number, lista = PARADAS): Marco[] {
  return texto.trim().split(/\s+/).map((m) => {
    const [nome, onde] = m.split('@');
    const t = indice(nome, lista);
    if (t < 0) throw new Error(`Parada desconhecida: ${nome}`);
    return { t, y: onde === 'fim' ? alto + altura - janela : alto - Number(onde) * janela };
  });
}

/**
 * Paradas presas na tela em pé ("nome" ou "nome1 nome2"): a câmera chega, anda devagar enquanto
 * o cartão está à mostra e só viaja perto da troca. A primeira vem rolando, sem outra por baixo.
 */
export function marcosPresos(nomes: string, alto: number, altura: number, janela: number, primeira = false): Marco[] {
  const l = nomes.trim().split(/\s+/).map((n) => n.split('@')[0]);
  const [de, ate] = [l[0], l[l.length - 1]].map((n) => {
    const t = indice(n, PARADAS_EM_PE);
    if (t < 0) throw new Error(`Parada desconhecida: ${n}`);
    return t;
  });
  const folga = VIAGEM / 2;
  return [
    { t: de, y: alto + (primeira ? -0.05 : folga) * janela },
    { t: ate, y: alto + altura - (1 + folga) * janela },
  ];
}

/** Ordena e garante que a câmera nunca volta quando a página desce. */
export function arruma(marcos: Marco[], limite: number): Marco[] {
  const l = marcos.map((m) => ({ t: m.t, y: Math.min(Math.max(m.y, 0), limite) })).sort((a, b) => a.t - b.t);
  for (let i = 1; i < l.length; i++) l[i].y = Math.max(l[i].y, l[i - 1].y + 1);
  return l;
}

export function tempoDaRolagem(y: number, l: Marco[]): number {
  if (!l.length) return 1;
  if (y <= l[0].y) return l[0].t;
  for (let i = 1; i < l.length; i++) if (y < l[i].y) return l[i - 1].t + ((l[i].t - l[i - 1].t) * (y - l[i - 1].y)) / (l[i].y - l[i - 1].y);
  return l[l.length - 1].t;
}
