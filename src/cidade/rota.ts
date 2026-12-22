// Amarra a página à câmera: cada marco da página é uma parada do trajeto.
// Sem DOM nem three, para poder ser testado.
import type { Chave } from '../viagem/motor';

export interface Parada extends Omit<Chave, 't'> {
  nome: string;
  /** Ajuste para a tela em pé, quando só recuar a câmera não basta. */
  pe?: Partial<Omit<Chave, 't'>>;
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
  { nome: 'quadra', p: [34, 7.4, 32], olhar: [38.6, 5, -3], fov: 48, desvio: [0, -0.36], pe: { p: [1, 7, 19], olhar: [35, 5, -4], fov: 60, desvio: [0, -0.34] } },
  { nome: 'flow1', p: [21.4, 2.9, 9.4], olhar: [22, 2.6, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'flow2', p: [22, 2.3, 5], olhar: [22.3, 1.5, -3], fov: 50, desvio: [0.36, 0] },
  { nome: 'lens1', p: [32.4, 2.9, 9.4], olhar: [33, 2.6, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'lens2', p: [33.4, 3, 4], olhar: [33, 1.7, -3], fov: 50, desvio: [0.36, 0] },
  { nome: 'conta1', p: [43.4, 2.7, 9.4], olhar: [44, 2.5, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'conta2', p: [44.2, 2.3, 5.2], olhar: [43.95, 1.8, -3], fov: 50, desvio: [0.37, 0], pe: { p: [44.9, 2.5, 6.4], olhar: [44.75, 1.7, -3], fov: 64, desvio: [0, 0.34] } },
  { nome: 'zap1', p: [54.4, 2.7, 9.4], olhar: [55, 2.5, -3], fov: 46, desvio: [0.3, 0] },
  { nome: 'zap2', p: [55.6, 2.2, 4.4], olhar: [54.9, 1.8, -3.4], fov: 50, desvio: [0.34, 0] },
  { nome: 'todos', p: [60, 8.5, 25], olhar: [44, 3.6, -3], fov: 50, desvio: [0.1, 0] },
  { nome: 'obra1', p: [69, 5.4, 19], olhar: [71.6, 7, -6], fov: 54, desvio: [0.36, 0] },
  { nome: 'obra2', p: [70.4, 3.8, 14], olhar: [71.4, 5.2, -6], fov: 52, desvio: [0.36, 0] },
  { nome: 'banca1', p: [86, 2.7, 8.4], olhar: [88, 1.95, -1.6], fov: 46, desvio: [0.38, 0] },
  { nome: 'banca2', p: [87.6, 2.2, 4.8], olhar: [88.1, 1.65, -1.6], fov: 46, desvio: [0.4, 0] },
  { nome: 'orelhao1', p: [97.8, 2.2, 6.6], olhar: [100.2, 2.3, -1.6], fov: 46, desvio: [0.36, 0] },
  { nome: 'orelhao2', p: [98.9, 2.2, 3.6], olhar: [100.3, 2.3, -2], fov: 48, desvio: [0.38, 0], pe: { p: [98.6, 2.6, 8.6], olhar: [100.1, 1.9, -1.6], fov: 60, desvio: [0, -0.5] } },
  { nome: 'ceu', p: [104, 40, 62], olhar: [58, 6, -14], fov: 50, desvio: [0, 0.1] },
];

/** Em pé, a câmera recua e a cena sobe para a metade livre da tela. */
export function emPe(p: Parada): Parada {
  const k = p.nome === 'chegada' || p.nome === 'ceu' ? 1.1 : /^sobre/.test(p.nome) ? 1.12 : 1.22;
  const loja = /^(flow|lens|conta|zap)/.test(p.nome);
  const recuo = p.p.map((v, i) => p.olhar[i] + (v - p.olhar[i]) * k) as [number, number, number];
  if (p.pe) return { ...p, ...p.pe };
  return { ...p, p: recuo, fov: Math.min(74, (p.fov ?? 46) + 18), desvio: [0, loja ? 0.34 : p.nome === 'inicio' ? -0.3 : 0.06] };
}

export const comTempo = (l: Parada[]): Chave[] => l.map(({ nome: _nome, pe: _pe, ...c }, i) => ({ ...c, t: i }));
export const indice = (nome: string) => PARADAS.findIndex((p) => p.nome === nome);

export interface Marco {
  /** Índice da parada. */
  t: number;
  /** Rolagem, em pixels, em que a câmera está nela. */
  y: number;
}

/** "nome@0.3": o alto do elemento a 30% da janela. "nome@fim": o pé do elemento no pé da janela. */
export function leMarcos(texto: string, alto: number, altura: number, janela: number): Marco[] {
  return texto.trim().split(/\s+/).map((m) => {
    const [nome, onde] = m.split('@');
    const t = indice(nome);
    if (t < 0) throw new Error(`Parada desconhecida: ${nome}`);
    return { t, y: onde === 'fim' ? alto + altura - janela : alto - Number(onde) * janela };
  });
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
