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
import { Perseguidor, Regulador, niveisDeNitidez } from './ritmo';
import { PARADAS, PARADAS_EM_PE, arruma, comTempo, indice, leMarcos, paradaEmPe, tempoDaRolagem, tempoPreso, type Marco } from './rota';
import { Voo, recorte } from './voo';

const raiz = document.documentElement;
/** O carro do Conta Aberta se desmonta quando a câmera chega nele. */
const CARRO = { x: 44, deitado: indice('conta1'), emPe: indice('conta', PARADAS_EM_PE) };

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
  // Mais nítido no celular, onde a tela é densa: a cena é pequena e o detalhe some primeiro.
  const densidade = Math.min(devicePixelRatio, leve ? 2.4 : 1.5);
  const pintor = new Pintor(renderer, densidade >= 2 ? 2 : 4);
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
  const deitado = new Percurso(comTempo(PARADAS));
  const voo = new Voo(PARADAS_EM_PE, Object.assign({}, ...lugares.map((l) => l.portas)), cena);
  let emPe = noPalco(), L = 0, A = 0, subida = 1;
  // O alvo tem o tamanho máximo e nunca é refeito: o que muda é a parte dele que cada quadro usa.
  const regulador = new Regulador(niveisDeNitidez(devicePixelRatio, leve ? 2.4 : 1.5, leve ? 1.2 : 0.55));
  function ajusta() {
    const l = canvas.clientWidth || innerWidth, a = canvas.clientHeight || innerHeight;
    const nl = Math.max(2, Math.round(l * densidade)), na = Math.max(2, Math.round(a * densidade));
    emPe = noPalco();
    camera.aspect = l / a;
    // Tablet em pé: o cartão ocupa menos da altura, então a cena sobe menos.
    subida = emPe ? mistura(1, 0.55, suave(0.58, 0.7, camera.aspect)) : 1;
    if (nl === L && na === A) return;
    L = nl;
    A = na;
    renderer.setSize(L, A, false);
    pintor.tamanho(L, A);
  }
  ajusta();
  addEventListener('resize', ajusta);

  /* ---- marcos da página ---- */
  const alvos = [...document.querySelectorAll<HTMLElement>('[data-marco]')];
  let marcos: Marco[] = [];
  function mede() {
    const fim = document.documentElement.scrollHeight - innerHeight;
    const l = alvos.flatMap((el) => {
      if (!el.getClientRects().length) return [];
      const texto = el.dataset.marco!, b = el.getBoundingClientRect();
      // Em pé, cada parada tem um ponto só de descanso; o topo e o rodapé descansam nas pontas da página.
      if (emPe) return [{ t: paradaEmPe(texto), y: el.classList.contains('parada') ? descanso(el) : b.top + scrollY < innerHeight ? 0 : fim }];
      return leMarcos(texto, b.top + scrollY, b.height, innerHeight);
    });
    marcos = arruma(l, fim);
  }
  const ondeEsta = () => (emPe ? tempoPreso : tempoDaRolagem)(rolagem, marcos);
  mede();
  addEventListener('resize', mede);
  new ResizeObserver(mede).observe(document.body);

  /* ---- desenho ---- */
  const foco = new THREE.Vector3(), dir = new THREE.Vector3();
  let tempo = 0, celula = '', piscar = 0;
  const rato = { x: 0, y: 0, sx: 0, sy: 0 };
  if (matchMedia('(pointer: fine)').matches)
    addEventListener('pointermove', (e) => { rato.x = (e.clientX / innerWidth) * 2 - 1; rato.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  /** Balanço de mão e ponteiro do mouse, por cima da pose do trajeto. */
  const gira = (c: THREE.Camera) => {
    c.rotateY(-rato.sx * 0.028 + Math.sin(tempo * 0.27) * 0.004);
    c.rotateX(-rato.sy * 0.018 + Math.sin(tempo * 0.39) * 0.003);
  };
  const doAlto = (c: THREE.Camera) => c.position.y > 7.6 && Math.abs(c.position.x + 44) > 6;

  /** Luzes, lugares e céu para uma câmera. As luzes são poucas e vão para onde ela olha. */
  function arma(c: THREE.PerspectiveCamera, dt: number) {
    const alto = doAlto(c), perto = alto ? 26 : 11, longe = alto ? 44 : 19;
    // Ponto para onde a câmera olha, na altura da calçada: dele saem luzes e sombra.
    c.getWorldDirection(dir);
    foco.copy(c.position).addScaledVector(dir, alto ? 30 : emPe ? 5.5 : 8.5);
    const lista = TODAS.map((l) => ({ l, w: l.forca * (1 - suave(perto, longe, Math.hypot(l.p[0] - foco.x, (l.p[1] - foco.y) * 0.8))) })).sort((a, b) => b.w - a.w);
    focos.forEach((f, i) => {
      const { l, w } = lista[i];
      f.position.set(...l.p);
      f.color.set(l.cor);
      f.distance = l.alcance;
      f.intensity = w * mistura(1, 0.35, dia);
    });
    for (const l of lugares) l.grupo.visible = alto || Math.abs(l.x - c.position.x) < 34;
    cenario.anima(tempo, dt, c, cenario.fioEm(foco.x));
  }

  /** Faz andar o que está perto de alguma das câmeras e refaz a sombra quando precisa. */
  function mexe(t: number, dt: number, cameras: THREE.Camera[], centro: number) {
    let mexeu = false;
    const passo = t - (emPe ? CARRO.emPe : CARRO.deitado);
    for (const l of lugares) {
      if (!l.anima || !cameras.some((c) => Math.abs(l.x - c.position.x) < (doAlto(c) ? 48 : 15))) continue;
      // Em pé a rolagem descansa num ponto só, então a cena acontece inteira assim que a câmera chega.
      l.anima({ dt, tempo, u: l.x !== CARRO.x ? 0 : emPe ? +(Math.abs(passo) < 0.35) : limita(passo, 0, 2) });
      mexeu = true;
    }
    // A sombra anda em passos, para não tremer, e só é refeita quando precisa.
    const cx = Math.round(centro / 3) * 3;
    if (`${cx}` === celula && !(mexeu && ++piscar % (leve ? 6 : 3) === 0)) return;
    celula = `${cx}`;
    astro.target.position.set(cx, 4, 0);
    astro.position.set(cx + mistura(16, -17, dia), mistura(40, 46, dia), 38);
    astro.target.updateMatrixWorld();
    astro.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }

  function pinta(t: number, dt: number) {
    tempo += dt;
    const k = 1 - Math.exp(-dt * 3);
    rato.sx += (rato.x - rato.sx) * k;
    rato.sy += (rato.y - rato.sy) * k;
    pintor.u.tempo.value = tempo;
    if (emPe) return pintaEmPe(t, dt);
    deitado.em(t, camera);
    camera.near = 0.1;
    gira(camera);
    if (camera.aspect >= 0.9 && camera.aspect < 1.6) camera.fov *= mistura(1.3, 1, (camera.aspect - 0.9) / 0.7);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -deitado.desvio[0];
    camera.projectionMatrix.elements[9] = -deitado.desvio[1];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    arma(camera, dt);
    mexe(t, dt, [camera], foco.x);
    pintor.u.rastro.value.set(0, 0, 0);
    pintor.fracao = regulador.escala / densidade;
    pintor.pinta(cena, camera);
  }

  /* ---- celular em pé: voo entre paradas, com portais ---- */
  // Malhas e texturas só vão para a placa de vídeo quando aparecem. Um desenho minúsculo de cada parada,
  // com a câmera descansando, tira esse engasgo do meio do voo.
  const previa = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), olho = new THREE.PerspectiveCamera(110, 1, 0.1, 420);
  const fila = PARADAS_EM_PE.map((_, i) => i).slice(2);
  let pausa = 0;
  function aquece() {
    if (!fila.length || ++pausa < 8) return;
    pausa = 0;
    const c = PARADAS_EM_PE[fila.shift()!];
    olho.position.set(...c.p);
    olho.lookAt(...c.olhar);
    olho.updateMatrixWorld();
    lugares.forEach((l) => (l.grupo.visible = Math.abs(l.x - olho.position.x) < 20));
    renderer.setRenderTarget(previa);
    renderer.render(cena, olho);
  }
  const antesVP = new THREE.Matrix4(), ponto = new THREE.Vector3(), rastro = pintor.u.rastro.value as THREE.Vector3;
  let ladoAntes = -1;
  /** Quanto a imagem andou desde o quadro anterior, no plano do assunto: vira borrão de movimento. */
  function medeRastro() {
    if (voo.lado === ladoAntes) {
      camera.getWorldDirection(dir);
      const D = 7 + Math.max(0, camera.position.y - 6) * 1.2;
      ponto.copy(camera.position).addScaledVector(dir, D);
      const e = antesVP.elements, antes = Math.max(0.5, e[3] * ponto.x + e[7] * ponto.y + e[11] * ponto.z + e[15]);
      const p = camera.projectionMatrix.elements, x = -p[8], y = -p[9];
      ponto.applyMatrix4(antesVP);
      const corta = (v: number, m: number) => Math.max(-m, Math.min(m, v * 0.55));
      rastro.set(corta((ponto.x - x) / 2, 0.05), corta((ponto.y - y) / 2, 0.05), corta(1 - D / antes, 0.16));
      if (rastro.lengthSq() < 2e-6) rastro.set(0, 0, 0);
    }
    ladoAntes = voo.lado;
    antesVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  }
  function pintaEmPe(t: number, dt: number) {
    voo.em(t, tempo, camera, subida, gira);
    medeRastro();
    const f = t - Math.floor(t), correndo = suave(0.03, 0.2, Math.min(f, 1 - f)), cheia = regulador.escala / densidade;
    // Correndo ninguém vê pixel, e nos portais a cidade é desenhada duas vezes.
    pintor.fracao = mistura(cheia, Math.min(cheia, Math.max(1.2 / densidade, cheia * 0.7)), correndo);
    const { malha, virtual } = voo;
    mexe(t, dt, malha ? [camera, virtual] : [camera], malha ? (camera.position.x + virtual.position.x) / 2 : camera.position.x);
    if (malha) {
      const alvo = pintor.portal, k = pintor.fracaoPortal, so = recorte(camera, malha, Math.round(alvo.width * k), Math.round(alvo.height * k));
      if (so) {
        malha.visible = false;
        arma(virtual, 0);
        pintor.pintaPortal(cena, virtual, so);
        malha.visible = true;
        const u = malha.material.uniforms;
        u.tDest.value = alvo.texture;
        u.usa.value = k;
        u.res.value.set(Math.round(L * pintor.fracao), Math.round(A * pintor.fracao));
      } else malha.visible = false;
    }
    arma(camera, dt);
    pintor.pinta(cena, camera);
  }

  /* ---- aquece os shaders antes de aparecer ---- */
  lugares.forEach((l) => (l.grupo.visible = true));
  if (emPe) voo.em(1, 0, camera, subida, gira);
  else {
    deitado.em(1, camera);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  renderer.setRenderTarget(pintor.cena);
  await renderer.compileAsync(cena, camera);
  for (const t of emPe ? [CARRO.emPe, 2.3, 2, 1] : [indice('conta2'), indice('sobre1'), 1]) {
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
  let S = ondeEsta(), antes = 0, rodando = false;
  const perseguidor = new Perseguidor(S);
  // Salto grande (menu, âncora, tecla End): a imagem escurece e volta já no lugar.
  let corte = 0, semVoo = false;
  addEventListener('palco:direto', () => (semVoo = true));
  const corFundo = () => {
    const c = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [8, 18, 14];
    pintor.u.corVeu.value.set(c[0] / 255, c[1] / 255, c[2] / 255);
  };
  function voa(dt: number) {
    if (semVoo) {
      // A rolagem deste salto já aconteceu, mas o evento dela pode chegar depois.
      rolagem = scrollY;
      perseguidor.salta((S = ondeEsta()));
      semVoo = false;
    }
    const meta = ondeEsta(), falta = Math.abs(meta - S);
    if (corte > 0 || falta > 2.2) {
      if (!corte) corFundo();
      corte += dt / 0.5;
      if (corte > 0.4) perseguidor.salta(meta);
      if (corte >= 1) corte = 0;
      pintor.u.veu.value = suave(0, 0.4, corte) * (1 - suave(0.45, 1, corte));
      S = perseguidor.x;
    } else S = perseguidor.anda(meta, dt, 0.66 / Math.max(1, falta));
    // O texto sai quando a câmera parte e volta quando ela está chegando.
    raiz.classList.toggle('voando', (corte > 0 && corte < 0.6) || Math.abs(S - Math.round(meta)) > 0.1);
  }
  // Virou o aparelho: a outra rota tem outra contagem, então a câmera vai direto.
  EM_PE.addEventListener('change', () => {
    ajusta();
    mede();
    perseguidor.salta((S = ondeEsta()));
    pintor.u.veu.value = corte = 0;
    raiz.classList.remove('voando');
  });
  if (direto) chega();
  let aquecendo = 90;
  function quadro(agora: number) {
    if (!rodando) return;
    const dt = Math.min(0.1, (agora - antes) / 1000);
    antes = agora;
    if (ate) {
      ate.t = Math.min(1, ate.t + dt / (emPe ? 2 : 3.6));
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
    if (emPe) voa(dt);
    else {
      const meta = ondeEsta();
      // Salto grande (âncora, tecla End): vai direto, sem atravessar a cidade correndo.
      S = Math.abs(meta - S) > 5 ? meta : S + (meta - S) * (1 - Math.exp(-dt * 5.5));
    }
    if (abertura < 1) abertura = abre(dt, rolagem > 60);
    if (dentro || mergulho.m > 0.05) {
      // Em voo a cena é desenhada de outro jeito: só mede parado.
      const parada = !(emPe && S % 1) && abertura >= 1;
      if (dentro && aquecendo-- < 0 && parada && !(emPe && fila.length)) regulador.mede(dt);
      if (emPe && parada) aquece();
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
