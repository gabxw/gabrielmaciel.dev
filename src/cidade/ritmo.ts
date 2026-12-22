// Ritmo do voo da câmera e nitidez da imagem no celular em pé.
// Sem DOM nem three, para poder ser testado.

/**
 * Persegue um alvo saindo devagar e chegando devagar (mola sem balanço). Diferente de seguir a
 * rolagem direto, o tempo do voo é o mesmo com um gesto fraco ou forte, e dá para mudar de alvo no meio.
 */
export class Perseguidor {
  x: number;
  v = 0;
  constructor(x = 0) {
    this.x = x;
  }
  anda(alvo: number, dt: number, tempo: number): number {
    const w = 2 / tempo, k = w * dt, e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const d = this.x - alvo, q = (this.v + w * d) * dt;
    this.v = (this.v - w * q) * e;
    this.x = alvo + (d + q) * e;
    if (Math.abs(this.x - alvo) < 0.0004 && Math.abs(this.v) < 0.002) { this.x = alvo; this.v = 0; }
    return this.x;
  }
  salta(x: number) {
    this.x = x;
    this.v = 0;
  }
}

/** Do mais nítido ao mais leve, sem passar da densidade da tela. */
export function niveisDeNitidez(densidade: number, teto: number, piso: number): number[] {
  const l = [Math.min(densidade, teto)];
  while (l[l.length - 1] * 0.8 >= piso - 0.001) l.push(Math.round(l[l.length - 1] * 80) / 100);
  return l;
}

const AMOSTRA = 24;
/**
 * Escolhe a resolução pelo que ela rende. Só fica mais baixa se baixar acelerou: quando o gargalo é o
 * processador, imagem borrada não devolve quadro nenhum, então a nitidez volta.
 */
export class Regulador {
  readonly niveis: number[];
  i = 0;
  private amostra: number[] = [];
  private volta: { i: number; m: number } | null = null;
  private pausa = 0;
  constructor(niveis: number[]) {
    this.niveis = niveis;
  }
  get escala() {
    return this.niveis[this.i];
  }
  /** Recebe a duração de cada quadro, em segundos. Devolve true quando a escala mudou. */
  mede(dt: number): boolean {
    if (dt > 0.25 || this.amostra.push(dt) < AMOSTRA) return false;
    // Mediana: um engasgo isolado do navegador não é motivo para baixar a resolução.
    const m = this.amostra.sort((a, b) => a - b)[AMOSTRA / 2];
    this.amostra.length = 0;
    if (this.volta) {
      const { i, m: antes } = this.volta;
      this.volta = null;
      if (m > antes * 0.88) {
        this.i = i;
        this.pausa = 40;
        return true;
      }
    }
    if (this.pausa-- > 0 || m <= 1 / 42) return false;
    // Se o peso for da placa de vídeo, o tempo cai com a área: vai direto ao nível que deve bastar.
    const pede = this.escala * Math.sqrt(1 / 48 / m), novo = this.niveis.findIndex((n, k) => k > this.i && n <= pede);
    const destino = novo < 0 ? this.niveis.length - 1 : novo;
    if (destino === this.i) return false;
    this.volta = { i: this.i, m };
    this.i = destino;
    return true;
  }
}
