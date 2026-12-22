// Junta a cidade à página: abertura, rolagem, dia e noite, luzes e desempenho.
import * as THREE from 'three';
import reflexosUrl from '../assets/cidade/reflexos.png?url';
import { mergulho } from '../scripts/mergulho';
import { EM_PE, descanso, noPalco } from '../scripts/palco';
import { currentScheme } from '../scripts/theme';
import { sorteio } from '../viagem/modelagem';
import { Percurso, Pintor } from '../viagem/motor';
import { limita, mistura, suave } from '../viagem/roteiro';
import { criaAvenida } from './avenida';
import { criaMateriais, respira, uDia, type Kit, type Lugar, type Luz, type TextosCidade } from './base';
import { criaCenario } from './cenario';
import { criaFim } from './fim';
import { criaQuarteirao } from './quarteirao';
import { criaQuarto } from './quarto';
import { PARADAS, PARADAS_EM_PE, arruma, comTempo, indice, leMarcos, marcosPresos, tempoDaRolagem, type Marco } from './rota';

const raiz = document.documentElement;
/** Parada em que começa a animação própria de cada lugar. */
const CENA_DE: [string, number][] = [['conta1', 44]];

async function carregaTelas(urls: Record<string, string>) {
  const l = new THREE.TextureLoader();
  const pares = await Promise.all(
    Object.entries(urls).map(async ([k, u]) => {
      const t = await l.loadAsync(u).catch(() => undefined);
      if (t) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
      }
      return [k, t] as const;
    }),
  );
  return Object.fromEntries(pares.filter(([, t]) => t)) as Record<string, THREE.Texture>;
}

/**
 * Reflexos do ambiente já filtrados, em vez de gerar na hora: a geração travava a abertura por 1 s.
 * A imagem é a saída de `ambiente()` (viagem/modelagem.ts) com faces de 64, guardada como raiz(v / 4):
 * fundo #0c1a17; painéis #ffd9a8 x3 em [6,2,4] 5x4, #8fd8c4 x2.6 em [0,6,-7] 16x5,
 * #dff5ea x3 em [-4,8,3] 8x5 e #2c4a3e x0.8 em [0,-5,0] 16x16.
 */
async function carregaReflexos() {
  const img = await new THREE.ImageLoader().loadAsync(reflexosUrl);
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(img, 0, 0);
  const { data } = x.getImageData(0, 0, c.width, c.height);
  const meio = new Uint16Array(data.length);
  const tabela = Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat((i / 255) ** 2 * 4));
  for (let i = 0; i < data.length; i++) meio[i] = tabela[data[i]];
  const t = new THREE.DataTexture(meio, c.width, c.height, THREE.RGBAFormat, THREE.HalfFloatType, THREE.CubeUVReflectionMapping as unknown as THREE.Mapping);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export async function montarCidade(canvas: HTMLCanvasElement, urls: Record<string, string>, textos: TextosCidade) {
  const telasProntas = carregaTelas(urls), reflexosProntos = carregaReflexos();
  await Promise.all(['700 60px "Bricolage Grotesque Variable"', '780 60px "Bricolage Grotesque Variable"'].map((f) => document.fonts.load(f))).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const leve = innerWidth < 900 || matchMedia('(pointer: coarse)').matches;
  const pintor = new Pintor(renderer);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 420);
  const cena = new THREE.Scene();
  const nevoa = new THREE.FogExp2('#12302a', 0.0088);
  cena.fog = nevoa;
  cena.background = new THREE.Color('#0c1411');
  cena.environment = await reflexosProntos;

  const kit: Kit = { r: sorteio(3107), MAT: criaMateriais(), telas: await telasProntas, textos, leve };
  const cenario = await criaCenario(cena, kit);
  await respira();
  const lugares: Lugar[] = [criaQuarto(kit)];
  await respira();
  lugares.push(...criaAvenida(kit));
  await respira();
  lugares.push(...(await criaQuarteirao(kit, renderer, camera)), ...(await criaFim(kit)));
  lugares.forEach((l) => cena.add(l.grupo));
  /* ---- luz ---- */
  const astro = new THREE.DirectionalLight('#a9dcd2', 1);
  astro.castShadow = true;
  astro.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  Object.assign(astro.shadow.camera, { left: -26, right: 26, top: 24, bottom: -18, near: 1, far: 110 });
  astro.shadow.bias = -0.0005;
  astro.shadow.normalBias = 0.05;
  const abobada = new THREE.HemisphereLight('#3f7f70', '#14251f', 1);
  cena.add(astro, astro.target, abobada);
  const TODAS: Luz[] = [...cenario.luzes, ...lugares.flatMap((l) => l.luzes)];
  const focos = Array.from({ length: leve ? 5 : 8 }, () => new THREE.PointLight('#fff', 0, 10, 1.7));
  cena.add(...focos);

  /* ---- noite e dia ---- */
  const dupla = (noite: string, dia: string) => [new THREE.Color(noite), new THREE.Color(dia)] as const;
  const CORES = { nevoa: dupla('#143a31', '#d5e3d8'), astro: dupla('#a4d8d0', '#fff0d2'), ceu: dupla('#3c7a6c', '#e6f4f0'), chao: dupla('#16281f', '#8d9a84') };
  function tinge(d: number) {
    uDia.value = d;
    nevoa.color.lerpColors(...CORES.nevoa, d);
    nevoa.density = mistura(0.0088, 0.0062, d);
    astro.color.lerpColors(...CORES.astro, d);
    astro.intensity = mistura(0.75, 3.1, d);
    abobada.color.lerpColors(...CORES.ceu, d);
    abobada.groundColor.lerpColors(...CORES.chao, d);
    abobada.intensity = mistura(0.95, 1.9, d);
    cena.environmentIntensity = mistura(0.34, 0.6, d);
    pintor.u.vinheta.value = mistura(0.42, 0.12, d);
    pintor.u.brilho.value = mistura(0.55, 0.22, d);
    cenario.tinge(d);
  }
  let dia = currentScheme() === 'light' ? 1 : 0;
  tinge(dia);

  /* ---- tamanho e resolução ---- */
  let escala = Math.min(devicePixelRatio, leve ? 1.25 : 1.5);
  const teto = escala;
  const deitado = new Percurso(comTempo(PARADAS)), retrato = new Percurso(comTempo(PARADAS_EM_PE));
  let percurso = deitado, rota = PARADAS, L = 0, A = 0, subida = 1;
  function ajusta() {
    const l = canvas.clientWidth || innerWidth, a = canvas.clientHeight || innerHeight;
    const nl = Math.max(2, Math.round(l * escala)), na = Math.max(2, Math.round(a * escala));
    percurso = noPalco() ? retrato : deitado;
    rota = noPalco() ? PARADAS_EM_PE : PARADAS;
    camera.aspect = l / a;
    // Tablet em pé: o cartão ocupa menos da altura, então a cena sobe menos.
    subida = noPalco() ? mistura(1, 0.55, suave(0.58, 0.7, camera.aspect)) : 1;
    if (nl === L && na === A) return;
    L = nl;
    A = na;
    renderer.setSize(L, A, false);
    pintor.tamanho(L, A);
  }
  ajusta();
  addEventListener('resize', ajusta);
  const tempos: number[] = [];
  let folga = 0, aquecendo = 90;
  function regula(dt: number) {
    if (dt > 0.25 || aquecendo-- > 0) return;
    if (tempos.push(dt) < 45) return;
    // Mediana: um engasgo isolado do navegador não é motivo para baixar a resolução.
    const m = tempos.sort((x, y) => x - y)[22];
    tempos.length = 0;
    if (m > 1 / 45 && escala > 0.55) escala = Math.max(0.55, escala * Math.max(0.75, Math.sqrt(1 / 54 / m)));
    else if (m < 1 / 57 && escala < teto - 0.02 && ++folga > 8) { escala = Math.min(teto, escala * 1.07); folga = 0; }
    else return;
    ajusta();
  }

  /* ---- marcos da página ---- */
  const alvos = [...document.querySelectorAll<HTMLElement>('[data-marco]')];
  let marcos: Marco[] = [];
  function mede() {
    // Em pé, a janela é a do quadro preso (100svh): innerHeight muda quando a barra do navegador some.
    const presa = noPalco(), janela = (presa && document.querySelector<HTMLElement>('.parada .quadro')?.offsetHeight) || innerHeight;
    const primeira = document.querySelector('.parada');
    const l = alvos.flatMap((el) => {
      if (!el.getClientRects().length) return [];
      const b = el.getBoundingClientRect();
      if (presa && el.classList.contains('parada')) return marcosPresos(el.dataset.marcoEmPe ?? el.dataset.marco!, b.top + scrollY, b.height, janela, el === primeira);
      return leMarcos(el.dataset.marco!, b.top + scrollY, b.height, janela, rota);
    });
    marcos = arruma(l, document.documentElement.scrollHeight - innerHeight);
  }
  mede();
  addEventListener('resize', mede);
  new ResizeObserver(mede).observe(document.body);

  /* ---- desenho ---- */
  const foco = new THREE.Vector3(), dir = new THREE.Vector3();
  let tempo = 0, celula = '', piscar = 0;
  const rato = { x: 0, y: 0, sx: 0, sy: 0 };
  if (matchMedia('(pointer: fine)').matches)
    addEventListener('pointermove', (e) => { rato.x = (e.clientX / innerWidth) * 2 - 1; rato.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  function pinta(t: number, dt: number) {
    tempo += dt;
    percurso.em(t, camera);
    const k = 1 - Math.exp(-dt * 3);
    rato.sx += (rato.x - rato.sx) * k;
    rato.sy += (rato.y - rato.sy) * k;
    camera.rotateY(-rato.sx * 0.028 + Math.sin(tempo * 0.27) * 0.004);
    camera.rotateX(-rato.sy * 0.018 + Math.sin(tempo * 0.39) * 0.003);
    if (camera.aspect >= 0.9 && camera.aspect < 1.6) camera.fov *= mistura(1.3, 1, (camera.aspect - 0.9) / 0.7);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -percurso.desvio[0];
    camera.projectionMatrix.elements[9] = -percurso.desvio[1] * subida;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    // Ponto para onde a câmera olha, na altura da calçada: dele saem luzes e sombra.
    camera.getWorldDirection(dir);
    const alto = camera.position.y > 7.6 && Math.abs(camera.position.x + 44) > 6;
    foco.copy(camera.position).addScaledVector(dir, alto ? 30 : 8.5);
    const perto = alto ? 26 : 11, longe = alto ? 44 : 19;
    const lista = TODAS.map((l) => ({ l, w: l.forca * (1 - suave(perto, longe, Math.hypot(l.p[0] - foco.x, (l.p[1] - foco.y) * 0.8))) })).sort((a, b) => b.w - a.w);
    focos.forEach((f, i) => {
      const { l, w } = lista[i];
      f.position.set(...l.p);
      f.color.set(l.cor);
      f.distance = l.alcance;
      f.intensity = w * mistura(1, 0.35, dia);
    });

    let mexeu = false;
    for (const l of lugares) {
      const d = Math.abs(l.x - camera.position.x);
      l.grupo.visible = alto || d < 34;
      if (!l.anima || !(alto ? d < 48 : d < 15)) continue;
      const cenaDe = CENA_DE.find(([, x]) => x === l.x), passo = cenaDe ? t - indice(cenaDe[0], rota) : 0;
      // Em pé a rolagem descansa num ponto só, então a cena acontece inteira assim que a câmera chega.
      const u = percurso === retrato ? +(passo > -0.1 && passo < 1.2) : limita(passo, 0, 2);
      l.anima({ dt, tempo, u: cenaDe ? u : 0 });
      mexeu = true;
    }
    cenario.anima(tempo, dt, camera, cenario.fioEm(foco.x));

    // A sombra anda em passos, para não tremer, e só é refeita quando precisa.
    const cx = Math.round(foco.x / 3) * 3, cz = 0;
    const agora = `${cx}`;
    if (agora !== celula || (mexeu && ++piscar % (leve ? 6 : 3) === 0)) {
      celula = agora;
      astro.target.position.set(cx, 4, cz);
      astro.position.set(cx + mistura(16, -17, dia), mistura(40, 46, dia), 38);
      astro.target.updateMatrixWorld();
      astro.updateMatrixWorld();
      renderer.shadowMap.needsUpdate = true;
    }
    pintor.u.tempo.value = tempo;
    pintor.pinta(cena, camera);
  }

  /* ---- aquece os shaders antes de aparecer ---- */
  lugares.forEach((l) => (l.grupo.visible = true));
  percurso.em(1, camera);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  renderer.setRenderTarget(pintor.cena);
  await renderer.compileAsync(cena, camera);
  for (const t of [indice('conta2', rota), indice('sobre1', rota), 1]) {
    pinta(t, 0);
    await respira();
  }

  /* ---- abertura: espaço, Belo Horizonte, cidade ---- */
  // Quem chega no meio da página (recarga, âncora, voltar) entra direto.
  const direto = scrollY > innerHeight * 0.4 || !!location.hash;
  let abertura = direto ? 1 : 0, dentro = false, espera = 0;
  const DESCIDA = 2.7, POUSO = 2.2;
  function recorta() {
    if (dentro) return;
    const a = mergulho.alvo;
    canvas.style.visibility = a && a.raio > 0.5 ? 'visible' : 'hidden';
    if (a) canvas.style.clipPath = `circle(${a.raio.toFixed(1)}px at ${a.x.toFixed(1)}px ${a.y.toFixed(1)}px)`;
  }
  mergulho.depois = recorta;
  function chega() {
    dentro = true;
    mergulho.m = 0;
    mergulho.ativo = false;
    mergulho.depois = null;
    canvas.style.visibility = 'visible';
    canvas.style.clipPath = 'none';
    raiz.classList.add('na-cidade');
  }
  let relogio = 0;
  function abre(dt: number, desceu: boolean) {
    if (!dentro) {
      if (!mergulho.vivo) {
        // Sem globo (falhou ou demorou), a cidade aparece do mesmo jeito.
        if ((espera += dt) > 4) chega();
        return 0;
      }
      // O globo se forma primeiro; quem já está rolando não espera.
      if (!desceu && performance.now() - mergulho.desde < 1900) return 0;
      relogio += dt * (desceu ? 2.6 : 1);
      mergulho.m = suave(0, DESCIDA, relogio) * 0.35 + limita(relogio / DESCIDA) ** 1.6 * 0.65;
      if (relogio >= DESCIDA) chega();
    } else relogio += dt * (desceu ? 2.6 : 1);
    return suave(DESCIDA * 0.45, DESCIDA + POUSO, relogio);
  }

  /* ---- passeio até a próxima parada, pelo botão do topo ---- */
  let ate: { de: number; para: number; t: number; alvo: HTMLElement } | null = null;
  // O encaixe da rolagem (celular em pé) puxaria a página de volta a cada quadro do passeio.
  const para = () => { if (ate) raiz.style.scrollSnapType = ''; ate = null; };
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, para, { passive: true });
  document.querySelectorAll<HTMLElement>('[data-viajar]').forEach((b) =>
    b.addEventListener('click', (e) => {
      const alvo = document.querySelector<HTMLElement>(b.getAttribute('href')!);
      if (!alvo) return;
      e.preventDefault();
      raiz.style.scrollSnapType = 'none';
      ate = { de: scrollY, para: noPalco() ? descanso(alvo) : alvo.getBoundingClientRect().top + scrollY + innerHeight * 0.02, t: 0, alvo };
    }),
  );

  // Lida no evento: ler scrollY a cada quadro obriga o navegador a refazer o layout.
  let rolagem = scrollY;
  addEventListener('scroll', () => (rolagem = scrollY), { passive: true });
  let S = tempoDaRolagem(rolagem, marcos), antes = 0, rodando = false;
  // Virou o aparelho: a outra rota tem outra contagem, então a câmera vai direto.
  EM_PE.addEventListener('change', () => { ajusta(); mede(); S = tempoDaRolagem(rolagem, marcos); });
  if (direto) chega();
  function quadro(agora: number) {
    if (!rodando) return;
    const dt = Math.min(0.1, (agora - antes) / 1000);
    antes = agora;
    if (ate) {
      ate.t = Math.min(1, ate.t + dt / 3.6);
      scrollTo({ top: mistura(ate.de, ate.para, suave(0, 1, ate.t)), behavior: 'instant' });
      if (ate.t >= 1) {
        // Como numa âncora comum: o teclado e o leitor de tela continuam daqui.
        ate.alvo.tabIndex = -1;
        ate.alvo.focus({ preventScroll: true });
        para();
      }
    }
    const alvoDia = currentScheme() === 'light' ? 1 : 0;
    if (dia !== alvoDia) {
      dia = Math.abs(alvoDia - dia) < 0.004 ? alvoDia : dia + (alvoDia - dia) * (1 - Math.exp(-dt * 3.2));
      tinge(dia);
      celula = '';
    }
    const meta = tempoDaRolagem(rolagem, marcos);
    // Salto grande (âncora, tecla End): vai direto, sem atravessar a cidade correndo.
    S = Math.abs(meta - S) > 5 ? meta : S + (meta - S) * (1 - Math.exp(-dt * 5.5));
    if (abertura < 1) abertura = abre(dt, rolagem > 60);
    if (dentro || mergulho.m > 0.05) {
      if (dentro) regula(dt);
      pinta(abertura < 1 ? mistura(0, S, abertura) : S, dt);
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
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    rodando = false;
    canvas.style.visibility = 'hidden';
    raiz.classList.remove('na-cidade');
    mergulho.ativo = true;
  });
  liga();
  raiz.classList.add('cidade-pronta');
}
