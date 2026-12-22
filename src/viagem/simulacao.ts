// O caminho de um pedido dentro do FlowForge, sem desenho nenhum.
// As regras seguem docs/execution-reliability.md e execution-dispatch.md do FlowForge.
// Os tempos são acelerados: lá a posse de um worker dura até 30 segundos.

export const TEMPO = {
  chegada: 1.5, // do bocal até o carimbo da API
  publica: 0.45, // intervalo entre publicações da outbox
  esteira: 2.4,
  etapa: 1.15,
  posse: 3.2,
  trava: 6.5, // quanto o worker fica travado antes de voltar
  recusa: 1.6, // o worker recusado mostra o aviso antes de voltar ao trabalho
  saida: 1.6,
  devolve: 1.6,
} as const;

/** Quatro etapas do workflow: condição, transformação, POST e log. */
export const ETAPAS = 4;
export const POST = 2;
/** Nichos da estante da outbox. */
export const LIMITE = 9;

export type Estado = 'outbox' | 'fila' | 'processando' | 'concluida' | 'desconhecida';

export interface Execucao {
  id: string;
  /** A peça que chegou pelo bocal: a mesma do começo ao fim. */
  peca: string;
  chave: string;
  auto: boolean;
  estado: Estado;
  /** Etapas já gravadas (checkpoints). */
  etapa: number;
  geracao: number;
  nicho: number;
  worker: number;
  /** Tempo no estado atual; na esteira, a posição de 0 a 1. */
  t: number;
  posts: number;
}

export interface Chegada {
  id: string;
  chave: string;
  auto: boolean;
  t: number;
}

export interface Worker {
  estado: 'livre' | 'trabalhando' | 'travado';
  exec: Execucao | null;
  /** Geração que este worker recebeu ao assumir. Pode estar velha. */
  geracao: number;
  /** Tempo na etapa atual. */
  t: number;
  /** Tempo que falta para a posse vencer. */
  posse: number;
  travadoHa: number;
  /** Tempo restante do aviso de gravação recusada. */
  recusado: number;
}

export type Evento =
  | { tipo: 'aceito' | 'repetido'; exec: string; chave: string; auto: boolean }
  | { tipo: 'fila-caiu' }
  | { tipo: 'fila-voltou'; esperando: number }
  | { tipo: 'worker-travou'; exec: string; worker: number; etapa: number }
  | { tipo: 'posse-venceu'; exec: string; worker: number }
  | { tipo: 'retomada'; exec: string; worker: number; etapa: number; geracao: number }
  | { tipo: 'recusado'; exec: string; worker: number; geracao: number }
  | { tipo: 'concluida' | 'desconhecida'; exec: string; auto: boolean }
  | { tipo: 'cheio' };

const PASSO = 1 / 60;
const FOLGA_ESTEIRA = 0.17;

export class Simulacao {
  filaLigada = true;
  chegadas: Chegada[] = [];
  /** Pedidos repetidos, voltando pela calha com a resposta da primeira vez. */
  devolvidas: Chegada[] = [];
  /** As ativas e as que acabaram há pouco e ainda estão saindo de cena. */
  execucoes: Execucao[] = [];
  workers: Worker[] = [novoWorker(), novoWorker()];
  contas = { aceitos: 0, concluidos: 0, desconhecidos: 0, repetidos: 0, posts: 0 };
  armado = false;

  private prefixo: string;
  private porChave = new Map<string, string>();
  private ultima: string | null = null;
  private serie = 0;
  private pecas = 0;
  private desdeUltimaPublicacao: number = TEMPO.publica;
  private resto = 0;
  private eventos: Evento[] = [];

  constructor(prefixo = 'pedido') {
    this.prefixo = prefixo;
  }

  ativas() {
    return this.execucoes.filter((e) => e.estado !== 'concluida' && e.estado !== 'desconhecida');
  }
  naOutbox() {
    return this.execucoes.filter((e) => e.estado === 'outbox');
  }
  drena(): Evento[] {
    return this.eventos.splice(0);
  }

  /** Manda um pedido novo. Devolve a chave, ou null quando a estante da demonstração está cheia. */
  enviar({ auto = false } = {}): string | null {
    if (this.ativas().length + this.chegadas.length >= LIMITE) {
      if (!auto) this.eventos.push({ tipo: 'cheio' });
      return null;
    }
    const chave = `${this.prefixo}-${1042 + this.serie++ * 7}`;
    if (!auto) this.ultima = chave;
    this.chega(chave, auto);
    return chave;
  }

  /** Manda de novo o último pedido do visitante, com a mesma chave. */
  repetir(): string | null {
    if (!this.ultima) return this.enviar();
    if (this.chegadas.length + this.devolvidas.length < LIMITE) this.chega(this.ultima, false);
    return this.ultima;
  }

  alternaFila() {
    this.filaLigada = !this.filaLigada;
    this.eventos.push(this.filaLigada ? { tipo: 'fila-voltou', esperando: this.naOutbox().length } : { tipo: 'fila-caiu' });
  }

  /** Trava quem está trabalhando. Sem ninguém trabalhando, fica armado para o próximo pedido. */
  travaWorker(): 'travou' | 'armado' | 'ja' {
    if (this.armado || this.workers.some((w) => w.estado === 'travado')) return 'ja';
    const ocupados = this.workers.filter((w) => w.estado === 'trabalhando');
    const alvo = ocupados.find((w) => !w.exec!.auto) ?? ocupados[0];
    if (!alvo) {
      this.armado = true;
      return 'armado';
    }
    this.trava(alvo);
    return 'travou';
  }

  passo(dt: number) {
    this.resto += dt;
    while (this.resto >= PASSO - 1e-9) {
      this.resto -= PASSO;
      this.tique(PASSO);
    }
  }

  private chega(chave: string, auto: boolean) {
    this.chegadas.push({ id: `p${this.pecas++}`, chave, auto, t: 0 });
  }

  private trava(w: Worker) {
    w.estado = 'travado';
    w.travadoHa = 0;
    this.eventos.push({ tipo: 'worker-travou', exec: w.exec!.id, worker: this.workers.indexOf(w), etapa: w.exec!.etapa });
  }

  private tique(dt: number) {
    this.recebe(dt);
    this.publica(dt);
    this.transporta(dt);
    this.workers.forEach((w, i) => this.trabalha(w, i, dt));
    for (const e of this.execucoes) if (e.estado !== 'fila') e.t += dt;
    this.execucoes = this.execucoes.filter((e) => !((e.estado === 'concluida' || e.estado === 'desconhecida') && e.t > TEMPO.saida));
    for (const d of this.devolvidas) d.t += dt;
    this.devolvidas = this.devolvidas.filter((d) => d.t < TEMPO.devolve);
  }

  // API: grava execução e outbox juntas e só então responde. Não olha para a fila.
  private recebe(dt: number) {
    for (const c of this.chegadas) c.t += dt;
    for (const c of this.chegadas.filter((x) => x.t >= TEMPO.chegada)) {
      const existente = this.porChave.get(c.chave);
      if (existente) {
        this.contas.repetidos++;
        this.devolvidas.push({ ...c, t: 0 });
        this.eventos.push({ tipo: 'repetido', exec: existente, chave: c.chave, auto: c.auto });
        continue;
      }
      const id = `exec-${(0x3a1 + this.contas.aceitos * 0x2f).toString(16)}`;
      this.porChave.set(c.chave, id);
      this.contas.aceitos++;
      this.execucoes.push({ id, peca: c.id, chave: c.chave, auto: c.auto, estado: 'outbox', etapa: 0, geracao: 0, nicho: this.nichoLivre(), worker: -1, t: 0, posts: 0 });
      this.eventos.push({ tipo: 'aceito', exec: id, chave: c.chave, auto: c.auto });
    }
    this.chegadas = this.chegadas.filter((x) => x.t < TEMPO.chegada);
  }

  private nichoLivre() {
    const usados = new Set(this.naOutbox().map((e) => e.nicho));
    for (let i = 0; i < LIMITE; i++) if (!usados.has(i)) return i;
    return 0;
  }

  // Publica a outbox em ordem, com um respiro para a peça assentar no nicho.
  private publica(dt: number) {
    this.desdeUltimaPublicacao += dt;
    if (!this.filaLigada || this.desdeUltimaPublicacao < TEMPO.publica) return;
    const proxima = this.naOutbox()[0];
    if (!proxima || proxima.t < 0.6) return;
    proxima.estado = 'fila';
    proxima.t = 0;
    // Vai para o fim da lista: a ordem da lista é a ordem na esteira.
    this.execucoes.push(...this.execucoes.splice(this.execucoes.indexOf(proxima), 1));
    this.desdeUltimaPublicacao = 0;
  }

  private transporta(dt: number) {
    if (!this.filaLigada) return;
    const naEsteira = this.execucoes.filter((e) => e.estado === 'fila');
    naEsteira.forEach((e, i) => {
      const teto = Math.max(e.t, 1 - i * FOLGA_ESTEIRA);
      e.t = Math.min(teto, e.t + dt / TEMPO.esteira);
    });
    const livre = this.workers.findIndex((w) => w.estado === 'livre' && w.recusado === 0);
    if (livre >= 0 && naEsteira[0]?.t >= 1) this.assume(this.workers[livre], livre, naEsteira[0]);
  }

  private assume(w: Worker, i: number, e: Execucao) {
    e.geracao++;
    // O envio do POST foi registrado e ninguém sabe se chegou: não manda outra vez.
    if (e.etapa === POST && e.posts > 0) {
      e.worker = i;
      this.termina(e, 'desconhecida');
      return;
    }
    e.estado = 'processando';
    e.worker = i;
    e.t = 0;
    Object.assign(w, { estado: 'trabalhando', exec: e, geracao: e.geracao, t: 0, posse: TEMPO.posse });
    if (e.geracao > 1) this.eventos.push({ tipo: 'retomada', exec: e.id, worker: i, etapa: e.etapa, geracao: e.geracao });
  }

  private trabalha(w: Worker, i: number, dt: number) {
    if (w.estado === 'livre') {
      w.recusado = Math.max(0, w.recusado - dt);
      return;
    }
    const e = w.exec!;
    if (w.estado === 'travado') {
      const antes = w.posse;
      w.posse -= dt;
      w.travadoHa += dt;
      if (antes > 0 && w.posse <= 0) {
        // O scanner devolve a execução pela outbox, do último checkpoint.
        Object.assign(e, { estado: 'outbox', t: 0, worker: -1, nicho: this.nichoLivre() });
        this.eventos.push({ tipo: 'posse-venceu', exec: e.id, worker: i });
      }
      if (w.travadoHa >= TEMPO.trava) {
        // Volta achando que ainda é o dono. A gravação leva a geração velha e é recusada.
        this.eventos.push({ tipo: 'recusado', exec: e.id, worker: i, geracao: w.geracao });
        Object.assign(w, novoWorker(), { recusado: TEMPO.recusa });
      }
      return;
    }
    w.posse = TEMPO.posse; // renova enquanto trabalha
    if (e.etapa === POST && e.posts === 0) {
      e.posts++; // registra o envio antes de enviar
      this.contas.posts++;
    }
    w.t += dt;
    if (this.armado && w.t > TEMPO.etapa * 0.45) {
      this.armado = false;
      this.trava(w);
      return;
    }
    if (w.t < TEMPO.etapa) return;
    w.t = 0;
    e.etapa++;
    if (e.etapa === ETAPAS) {
      this.termina(e, 'concluida');
      Object.assign(w, novoWorker());
    }
  }

  private termina(e: Execucao, estado: 'concluida' | 'desconhecida') {
    e.estado = estado;
    e.t = 0;
    this.contas[estado === 'concluida' ? 'concluidos' : 'desconhecidos']++;
    this.eventos.push({ tipo: estado, exec: e.id, auto: e.auto });
  }
}

function novoWorker(): Worker {
  return { estado: 'livre', exec: null, geracao: 0, t: 0, posse: 0, travadoHa: 0, recusado: 0 };
}
