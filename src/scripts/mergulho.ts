// Combinado entre o globo (world.ts) e a cidade (cidade/montar.ts), que vivem em
// canvas separados: a cidade diz o quanto mergulhar, o globo diz onde está o buraco.
export const mergulho = {
  /** 0 longe, 1 dentro. */
  m: 0,
  /** Falso quando a cidade cobre a tela: o globo para de desenhar. */
  ativo: true,
  /** O globo está montado e desenhando. */
  vivo: false,
  /** Momento em que o globo começou a se formar, em ms de performance.now(). */
  desde: 0,
  /** Centro e raio do buraco, em pixels de CSS dentro do canvas. */
  alvo: null as { x: number; y: number; raio: number } | null,
  /** Chamado pelo globo no fim do quadro, para o recorte andar junto com ele. */
  depois: null as (() => void) | null,
};
