// Liga a rolagem, a forja, a simulação e os controles. Fica na página do FlowForge.
import * as THREE from 'three';
import { BOCA, criaForja, type Forja, type TextosForja } from './forja';
import { Percurso, Pintor, type Chave } from './motor';
import { FIM, SABOTAGEM, SAIDA, legendaEm, limita, mistura, posicaoDaRolagem, quadroDaSimulacao, quadroDaViagem, suave, veuDeSaida } from './roteiro';
import { Simulacao, type Evento } from './simulacao';

export interface Textos extends TextosForja {
  /** Prefixo da chave de idempotência mostrada no registro. */
  chave: string;
  registro: Record<Evento['tipo'] | 'fila-voltou-vazia' | 'armado' | 'ja', string>;
  contas: { aceitos: string; concluidos: string; desconhecidos: string; perdidos: string };
}

// Computador: a oficina inteira cabe de lado. Em pé, a câmera olha pela diagonal.
const DEITADO: Chave[] = [
  { t: -0.8, p: [-9.6, 7.8, 8.4], olhar: [-6.4, 1.2, 0], fov: 46 },
  { t: 0.1, p: [-9.2, 6.4, 7.0], olhar: [-6.8, 1.4, 0], fov: 46 },
  { t: 0.62, p: [-8.7, 3.0, 5.4], olhar: [-7.2, 1.9, 0], fov: 46 },
  { t: 1.05, p: [-7.9, 2.1, 5.3], olhar: [-6.8, 1.9, 0], fov: 46 },
  { t: 1.4, p: [-3.5, 2.2, 3.6], olhar: [-3.2, 2.15, -2.4], fov: 48 },
  { t: 1.62, p: [-3.0, 2.1, 3.3], olhar: [-2.9, 1.95, -2.4], fov: 48 },
  { t: 1.95, p: [0.2, 2.1, 4.1], olhar: [0.9, 1.75, 0], fov: 46 },
  { t: 2.3, p: [3.6, 2.3, 5.4], olhar: [5.6, 1.7, 0.9], fov: 46 },
  { t: 2.62, p: [3.9, 2.2, 5.2], olhar: [5.9, 1.8, 1.0], fov: 46 },
  { t: 2.95, p: [0.7, 5.2, 14.2], olhar: [0.7, 1.9, -0.6], fov: 44 },
  { t: 3.9, p: [1.3, 4.9, 13.6], olhar: [1.0, 1.9, -0.6], fov: 44 },
  // Entre as duas bigornas: por fora, a placa do worker taparia a boca.
  { t: 4.2, p: [3.6, 3.0, 1.2], olhar: [10.4, 2.4, 0], fov: 48 },
  { t: 4.42, p: [8.2, 2.5, 0], olhar: [12, 2.4, 0], fov: 50 },
  { t: 4.6, p: [BOCA.x + 0.4, BOCA.y, 0], olhar: [BOCA.x + 3, BOCA.y, 0], fov: 50 },
];
const EM_PE: Chave[] = [
  { t: -0.8, p: [-9.8, 8.2, 9.4], olhar: [-7.0, 1.6, 0], fov: 56 },
  { t: 0.1, p: [-9.2, 6.6, 7.6], olhar: [-7.2, 1.6, 0], fov: 56 },
  { t: 0.62, p: [-8.6, 3.2, 6.2], olhar: [-7.2, 1.6, 0], fov: 56 },
  { t: 1.05, p: [-7.9, 2.3, 5.6], olhar: [-7.1, 1.4, 0], fov: 56 },
  { t: 1.4, p: [-3.8, 2.5, 4.6], olhar: [-3.5, 1.7, -2.4], fov: 58 },
  { t: 1.62, p: [-3.4, 2.4, 4.3], olhar: [-3.4, 1.6, -2.4], fov: 58 },
  { t: 1.95, p: [-0.6, 2.8, 5.2], olhar: [0.9, 1.3, 0], fov: 56 },
  { t: 2.3, p: [3.0, 2.8, 6.8], olhar: [5.8, 1.3, 1.2], fov: 56 },
  { t: 2.62, p: [3.4, 2.7, 6.4], olhar: [6.0, 1.3, 1.2], fov: 56 },
  { t: 2.95, p: [9.6, 7.0, 13.8], olhar: [2.8, 1.2, 0.4], fov: 74 },
  { t: 3.9, p: [9.4, 6.7, 13.4], olhar: [2.9, 1.2, 0.4], fov: 74 },
  { t: 4.2, p: [3.6, 3.0, 1.2], olhar: [10.4, 2.4, 0], fov: 58 },
  { t: 4.42, p: [8.2, 2.5, 0], olhar: [12, 2.4, 0], fov: 58 },
  { t: 4.6, p: [BOCA.x + 0.4, BOCA.y, 0], olhar: [BOCA.x + 3, BOCA.y, 0], fov: 58 },
];

const PARADA = SABOTAGEM + 0.25;
const ENTRE_AUTOMATICOS = 4.4;

export function montarViagem(raiz: HTMLElement, textos: Textos, com3d: boolean) {
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imersivo = com3d && !calmo;
  const canvas = $<HTMLCanvasElement>('[data-forja]');
  const palco = $('[data-palco]');
  const painel = $('[data-sabotagem]');
  const paradas = [...raiz.querySelectorAll<HTMLElement>('[data-parada]')];
  const registro = $('[data-registro]');
  const situacao = $('[data-situacao]');
  const contas = $('[data-contas]');
  const botaoFila = $<HTMLButtonElement>('[data-acao="fila"]');
  const botaoPausa = $<HTMLButtonElement>('[data-acao="pausa"]');

  const sim = new Simulacao(textos.chave);
  let pausado = false;
  let proximoAutomatico = 0.4;

  /* ---- registro e controles: funcionam com ou sem 3D ---- */
  const troca = (t: string, d: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(d[k] ?? ''));
  function anota(tipo: keyof Textos['registro'], dados: Record<string, string | number> = {}) {
    const li = document.createElement('li');
    li.dataset.tipo = tipo;
    li.textContent = troca(textos.registro[tipo], dados);
    registro.prepend(li);
    while (registro.children.length > 6) registro.lastElementChild!.remove();
    situacao.textContent = li.textContent;
  }
  let contasAntes = '';
  function atualizaRegistro() {
    for (const e of sim.drena()) {
      if ('auto' in e && e.auto && e.tipo !== 'desconhecida') continue;
      if (e.tipo === 'fila-voltou' && !e.esperando) anota('fila-voltou-vazia');
      else {
        const d = { ...e } as unknown as Record<string, string | number>;
        if ('worker' in e) d.worker = e.worker + 1;
        if (e.tipo === 'retomada') d.etapa = e.etapa + 1;
        anota(e.tipo, d);
      }
    }
    const c = sim.contas;
    const perdidos = c.aceitos - sim.ativas().length - c.concluidos - c.desconhecidos;
    const txt = [
      `${textos.contas.aceitos} ${c.aceitos}`,
      `${textos.contas.concluidos} ${c.concluidos}`,
      ...(c.desconhecidos ? [`${textos.contas.desconhecidos} ${c.desconhecidos}`] : []),
      `${textos.contas.perdidos} ${perdidos}`,
    ].join(', ');
    if (txt !== contasAntes) contas.textContent = contasAntes = txt;
  }
  const alterna = (b: HTMLButtonElement, ativo: boolean) => {
    b.dataset.ativo = String(ativo);
    b.querySelector('[data-rotulo]')!.textContent = (ativo ? b.dataset.ligado : b.dataset.desligado)!;
  };
  const acoes: Record<string, () => void> = {
    mandar: () => void sim.enviar(),
    repetir: () => void sim.repetir(),
    fila: () => {
      sim.alternaFila();
      alterna(botaoFila, !sim.filaLigada);
    },
    travar: () => {
      const r = sim.travaWorker();
      if (r !== 'travou') anota(r);
    },
    pausa: () => {
      pausado = !pausado;
      alterna(botaoPausa, pausado);
    },
  };
  painel.addEventListener('click', (e) => {
    const acao = (e.target as HTMLElement).closest<HTMLElement>('[data-acao]')?.dataset.acao;
    if (!acao) return;
    // Mexer na oficina parada não faria nada visível: volta a andar.
    if (pausado && acao !== 'pausa') acoes.pausa();
    acoes[acao]();
    atualizaRegistro();
  });

  function andaSimulacao(dt: number) {
    if (pausado) return;
    // Com movimento reduzido nada começa sozinho.
    if (!calmo && (proximoAutomatico -= dt) <= 0) {
      proximoAutomatico = ENTRE_AUTOMATICOS;
      if (sim.ativas().length + sim.chegadas.length < (sim.filaLigada ? 4 : 6)) sim.enviar({ auto: true });
    }
    sim.passo(dt);
    atualizaRegistro();
  }

  /* ---- posição na viagem ---- */
  let topo = 0;
  let altura = 1;
  let tamanho = 1;
  let medido = false;
  const vaiPara = (s: number) => scrollTo({ top: topo + s * altura, behavior: 'instant' });
  const mede = () => {
    const s = posicaoDaRolagem(scrollY, topo, altura);
    const antiga = altura;
    topo = raiz.getBoundingClientRect().top + scrollY;
    altura = palco.offsetHeight || innerHeight;
    tamanho = raiz.offsetHeight;
    // Girou o celular ou mudou a janela no meio da viagem: fica no mesmo ponto dela.
    if (imersivo && medido && Math.abs(altura - antiga) > 1 && s > 0 && s < FIM) vaiPara(s);
    medido = true;
  };
  mede();
  addEventListener('resize', mede);
  new ResizeObserver(mede).observe(document.body);

  if (imersivo) {
    // Teclado: entrar nos controles leva a câmera até eles.
    painel.addEventListener('focusin', () => {
      const s = posicaoDaRolagem(scrollY, topo, altura);
      if (s < SABOTAGEM - 0.1 || s > SAIDA + 0.1) {
        vaiPara(PARADA);
      }
    });
  }

  /* ---- 3D ---- */
  let forja: Forja | null = null;
  let desenha3d: ((s: number, dt: number) => void) | null = null;
  const corDaPagina = () => new THREE.Color().setStyle(getComputedStyle(document.body).backgroundColor);

  async function acende() {
    await Promise.all(['700 60px "Bricolage Grotesque Variable"', '800 60px "Bricolage Grotesque Variable"'].map((f) => document.fonts.load(f))).catch(() => {});
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const leve = innerWidth < 900 || matchMedia('(pointer: coarse)').matches;
    const pintor = new Pintor(renderer);
    const camera = new THREE.PerspectiveCamera(46, 1, 0.05, 80);
    const f = await criaForja(renderer, textos, { corPagina: corDaPagina(), leve });
    const aplicaTema = () => {
      const c = corDaPagina();
      f.pagina(c);
      const s = c.clone().convertLinearToSRGB();
      pintor.u.corVeu.value.set(s.r, s.g, s.b);
    };
    aplicaTema();
    addEventListener('schemechange', aplicaTema);

    // Resolução que se ajusta ao aparelho.
    let escala = Math.min(devicePixelRatio, leve ? 1.25 : 1.5);
    const teto = escala;
    let L = 0, A = 0, percurso = new Percurso(DEITADO), emPe = false;
    const ajusta = () => {
      const l = canvas.clientWidth || innerWidth, a = canvas.clientHeight || innerHeight;
      const nl = Math.max(2, Math.round(l * escala)), na = Math.max(2, Math.round(a * escala));
      if (nl === L && na === A) return;
      L = nl;
      A = na;
      renderer.setSize(L, A, false);
      pintor.tamanho(L, A);
      camera.aspect = l / a;
      if (camera.aspect < 0.9 !== emPe) {
        emPe = !emPe;
        percurso = new Percurso(emPe ? EM_PE : DEITADO);
      }
    };
    ajusta();
    addEventListener('resize', ajusta);
    const tempos: number[] = [];
    let folga = 0, aquecendo = 90;
    const regula = (dt: number) => {
      if (dt > 0.25 || aquecendo-- > 0) return;
      if (tempos.push(dt) < 45) return;
      // Mediana: um engasgo isolado do navegador não é motivo para baixar a resolução.
      const m = tempos.sort((x, y) => x - y)[22];
      tempos.length = 0;
      if (m > 1 / 45 && escala > 0.55) escala = Math.max(0.55, escala * Math.max(0.75, Math.sqrt(1 / 54 / m)));
      else if (m < 1 / 57 && escala < teto - 0.02 && ++folga > 8) escala = Math.min(teto, escala * 1.07), (folga = 0);
      else return;
      ajusta();
    };

    const rato = { x: 0, y: 0, sx: 0, sy: 0 };
    if (!calmo && matchMedia('(pointer: fine)').matches)
      addEventListener('pointermove', (e) => { rato.x = (e.clientX / innerWidth) * 2 - 1; rato.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

    let tempo = 0;
    const pinta = (s: number, dt: number) => {
      if (!calmo) regula(dt);
      if (!pausado) tempo += dt;
      const viajando = !calmo && s < SABOTAGEM + 0.12;
      const q = viajando ? quadroDaViagem(s) : quadroDaSimulacao(sim);
      percurso.em(calmo ? 3.4 : limita(s, -0.8, FIM), camera);
      f.desenha(q, pausado ? 0 : dt, tempo, calmo, camera, A / escala);
      if (!calmo) {
        const k = 1 - Math.exp(-dt * 3);
        rato.sx += (rato.x - rato.sx) * k;
        rato.sy += (rato.y - rato.sy) * k;
        camera.rotateY(-rato.sx * 0.03 + Math.sin(tempo * 0.31) * 0.003);
        camera.rotateX(-rato.sy * 0.02 + Math.sin(tempo * 0.43) * 0.002);
      }
      if (camera.aspect > 0.9 && camera.aspect < 1.6) camera.fov *= mistura(1.32, 1, (camera.aspect - 0.9) / 0.7);
      camera.updateProjectionMatrix();
      // Sobe a imagem para os controles não taparem a oficina.
      if (!calmo) camera.projectionMatrix.elements[9] = -mistura(0, emPe ? 0.36 : 0.22, suave(SABOTAGEM - 0.3, SABOTAGEM, s) * (1 - suave(SAIDA, SAIDA + 0.25, s)));
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
      pintor.u.tempo.value = tempo;
      pintor.u.veu.value = calmo ? 0 : veuDeSaida(s);
      pintor.u.travessia.value = calmo ? 0 : Math.exp(-(((s - FIM) / 0.16) ** 2));
      pintor.pinta(f.cena, camera);
    };
    // Aquece os shaders antes de aparecer.
    percurso.em(3.2, camera);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setRenderTarget(pintor.cena);
    await renderer.compileAsync(f.cena, camera);
    pinta(3.2, 0);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); forja = null; desenha3d = null; raiz.classList.remove('acesa'); canvas.style.visibility = 'hidden'; });
    forja = f;
    desenha3d = pinta;
    raiz.classList.add('acesa');
  }

  /* ---- quadro a quadro ---- */
  let S = NaN;
  let antes = 0;
  let legenda = -2;
  let rodando = false;
  function quadroImersivo(dt: number) {
    const meta = posicaoDaRolagem(scrollY, topo, altura);
    // Salto grande (âncora, recarga, tecla End): vai direto, sem correr pela oficina.
    S = Number.isNaN(S) || Math.abs(meta - S) > 1.4 ? meta : S + (meta - S) * (1 - Math.exp(-dt * 7));
    // A cena é fixa e a seção passa por cima dela: só aparece no pedaço da janela que a seção ocupa.
    const alto = Math.max(0, topo - scrollY), pe = Math.max(0, altura - (topo + tamanho - scrollY));
    const dentro = alto < altura && pe < altura;
    raiz.classList.toggle('na-forja', S >= 0 && S < FIM);

    const l = legendaEm(S);
    if (l !== legenda) {
      legenda = l;
      paradas.forEach((p, i) => p.classList.toggle('viva', i === l));
      painel.classList.toggle('viva', l === 4);
    }
    if (!forja || !desenha3d) return;
    if (!dentro) {
      canvas.style.visibility = 'hidden';
      return;
    }
    canvas.style.visibility = 'visible';
    canvas.style.clipPath = `inset(${alto.toFixed(1)}px 0 ${pe.toFixed(1)}px)`;
    if (S > SABOTAGEM - 0.15 && S < SAIDA + 0.4) andaSimulacao(dt);
    desenha3d(S, dt);
  }

  let visivel = false;
  function quadro(agora: number) {
    if (!rodando) return;
    const dt = Math.min(0.1, (agora - antes) / 1000);
    antes = agora;
    if (imersivo) quadroImersivo(dt);
    else if (visivel) {
      andaSimulacao(dt);
      desenha3d?.(0, dt);
    }
    requestAnimationFrame(quadro);
  }
  const liga = () => {
    if (rodando || document.hidden) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? (rodando = false) : liga()));
  new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(raiz);
  atualizaRegistro();
  liga();
  if (com3d) acende().catch((e) => { console.warn('A forja não abriu:', e); raiz.classList.add('sem3d'); });
}
