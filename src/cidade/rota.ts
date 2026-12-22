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

/** Na tela em pé o texto fica embaixo: o assunto sobe para o meio da metade livre. */
const ALTO: [number, number] = [0, 0.37];

/** Parada do celular em pé: a câmera descansa nela e voa até a seguinte. */
export interface Cena extends Parada {
  /** Moldura por onde a câmera entra para ir à próxima. Sem ela, o voo é livre. */
  porta?: string;
  /** Por onde a câmera sai quando chega aqui por uma moldura. */
  entra?: Pick<Chave, 'p' | 'olhar'>;
  /** Pontos no meio do voo livre até a próxima, com t de 0 a 1. */
  via?: Chave[];
}

/**
 * Trajeto na tela em pé: uma cena por parada, quase sempre de dentro do lugar e em ângulo. A fachada
 * inteira só aparece no voo de chegada.
 */
export const PARADAS_EM_PE: Cena[] = [
  { nome: 'chegada', p: [-74, 96, 66], olhar: [-42, 0, -8], fov: 56, desvio: [0, 0.2] },
  { nome: 'inicio', p: [-66, 20, 44], olhar: [-40, 13, -8], fov: 54, desvio: [0, 0.4], via: [{ t: 0.62, p: [-48.5, 13.4, 13], olhar: [-44, 11, -3], fov: 60, desvio: [0, 0.3] }] },
  { nome: 'sobre', p: [-46, 11.1, 0.7], olhar: [-43.7, 10.4, -5.4], fov: 74, desvio: ALTO, porta: 'monitor' },
  { nome: 'roma', p: [-22.9, 2.3, -0.7], olhar: [-24.7, 1.9, -6.6], fov: 80, desvio: ALTO, entra: { p: [-24, 5.4, 15], olhar: [-24, 4.4, -3] }, porta: 'painel' },
  { nome: 'spm', p: [-7.4, 2, 2.4], olhar: [-9.5, 1.5, -3], fov: 72, desvio: ALTO, entra: { p: [-9, 3.4, 13], olhar: [-9, 3.2, -3] }, porta: 'computador' },
  { nome: 'eletrico', p: [1.5, 1.7, 2.6], olhar: [3.5, 2.2, -3], fov: 72, desvio: ALTO, entra: { p: [3, 3.4, 13], olhar: [3, 3.2, -3] }, porta: 'lampada' },
  { nome: 'estudos', p: [-3, 23, 27], olhar: [13, 18.5, -30], fov: 64, desvio: ALTO, entra: { p: [-12, 29, 48], olhar: [8, 20, -20] } },
  { nome: 'quadra', p: [8.6, 13, 26.4], olhar: [38.4, 2.4, -6], fov: 68, desvio: [0, 0.3], via: [{ t: 0.55, p: [17.5, 5.4, 15], olhar: [22, 3.4, -3], fov: 66, desvio: [0, 0.2] }] },
  { nome: 'flow', p: [20.8, 1.75, 1.3], olhar: [23, 0.9, -2.6], fov: 74, desvio: ALTO, porta: 'boca' },
  { nome: 'lens', p: [31.3, 3.2, 1.3], olhar: [33.2, 1.25, -2.5], fov: 74, desvio: ALTO, entra: { p: [33, 3.6, 14], olhar: [33, 3.4, -3] }, porta: 'lente' },
  { nome: 'conta', p: [48.4, 2.1, 4], olhar: [44.3, 1.4, -2.8], fov: 70, desvio: ALTO, entra: { p: [44, 3.6, 14], olhar: [44, 3.4, -3] }, porta: 'totem' },
  { nome: 'zap', p: [52.9, 2.1, 1.7], olhar: [55.9, 1.5, -3.6], fov: 74, desvio: ALTO, entra: { p: [55, 3.6, 14], olhar: [55, 3.4, -3] }, via: [{ t: 0.45, p: [60, 3.4, 9.5], olhar: [66, 4.6, -5], fov: 68, desvio: [0, 0.2] }] },
  { nome: 'obra', p: [69.4, 2.2, 10.5], olhar: [71.6, 6.4, -6], fov: 72, desvio: ALTO, via: [{ t: 0.5, p: [79, 3.2, 11], olhar: [86, 2.6, -1], fov: 66, desvio: [0, 0.2] }] },
  { nome: 'banca', p: [87.4, 2.1, 1.5], olhar: [88.75, 1.35, -1.2], fov: 74, desvio: ALTO, porta: 'livro' },
  { nome: 'orelhao', p: [98.7, 1.9, 3.2], olhar: [100.2, 1.95, -1.8], fov: 66, desvio: ALTO, entra: { p: [96, 4.6, 11], olhar: [100, 2.4, -2] } },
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

/** A parada do celular em pé que corresponde aos marcos de um elemento: "roma1@0.9 roma2@fim" é a "roma". */
export function paradaEmPe(marcos: string): number {
  const nome = marcos.trim().split('@')[0].replace(/\d+$/, ''), t = indice(nome, PARADAS_EM_PE);
  if (t < 0) throw new Error(`Parada desconhecida: ${nome}`);
  return t;
}

/** Entre dois pontos de descanso a câmera só começa a sair depois de um pedaço do gesto e chega antes do fim. */
export function tempoPreso(y: number, descansos: Marco[]): number {
  const t = tempoDaRolagem(y, descansos), i = Math.floor(t), f = Math.min(1, Math.max(0, (t - i - 0.12) / 0.76));
  return i + f * f * (3 - 2 * f);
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
