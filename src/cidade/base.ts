// Peças comuns da cidade: materiais, letreiros, janelas acesas e o formato de um lugar.
import * as THREE from 'three';
import { Montador, caixa, caixaR, tela, type P3, type sorteio } from '../viagem/modelagem';

export const FONTE = '"Bricolage Grotesque Variable", system-ui, sans-serif';
export const VERDE = '#4ade80';
export const forte = (c: THREE.ColorRepresentation, k: number) => new THREE.Color(c).multiplyScalar(k);
/** Devolve a vez ao navegador entre um pedaço e outro da montagem. */
export const respira = () => new Promise((ok) => setTimeout(ok));

/** 0 noite, 1 dia. Um valor só, lido por todos os materiais. */
export const uDia = { value: 0 };

export interface Luz {
  p: P3;
  cor: string;
  forca: number;
  alcance: number;
}
export interface Momento {
  dt: number;
  tempo: number;
  /** Quanto da parada já passou, de 0 a 1. */
  u: number;
}
/** Moldura por onde a câmera entra: o eixo z do nó aponta para quem chega. */
export interface Porta {
  no: THREE.Object3D;
  l: number;
  a: number;
  disco?: boolean;
  tipo: 'tela' | 'vidro' | 'papel';
  cor?: string;
}
export interface Lugar {
  portas?: Record<string, Porta>;
  grupo: THREE.Group;
  luzes: Luz[];
  /** Centro em x, para ligar e desligar pela distância. */
  x: number;
  anima?: (m: Momento) => void;
}
export interface Kit {
  r: ReturnType<typeof sorteio>;
  MAT: ReturnType<typeof criaMateriais>;
  telas: Record<string, THREE.Texture>;
  textos: TextosCidade;
  leve: boolean;
}
export interface TextosCidade {
  empresas: [string, string, string];
  custos: string[];
  quadro: [string, string, string];
  banca: string;
  obra: string;
}

/** Janelas desenhadas no próprio material, pela posição no mundo: uma chamada só para a cidade toda. */
function comJanelas(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uDia = uDia;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo; varying vec3 vFace;')
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vec4 noMundo = vec4(transformed, 1.); vec3 face = objectNormal;
        #ifdef USE_INSTANCING
          noMundo = instanceMatrix * noMundo; face = mat3(instanceMatrix) * face;
        #endif
        vMundo = (modelMatrix * noMundo).xyz; vFace = normalize(mat3(modelMatrix) * face);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vMundo; varying vec3 vFace; uniform float uDia;
        float sorte(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        if (abs(vFace.y) < .5) {
          bool deFrente = abs(vFace.z) > .5;
          vec2 q = vec2(deFrente ? vMundo.x : vMundo.z, vMundo.y) / vec2(1.5, 1.9);
          float fundo = floor((deFrente ? vMundo.z : vMundo.x) * .5 + .13);
          vec2 c = floor(q), f = fract(q), w = fwidth(q);
          vec2 b = smoothstep(vec2(.2, .24) - w, vec2(.2, .24) + w, f) * (1. - smoothstep(vec2(.8, .8) - w, vec2(.8, .8) + w, f));
          float vidro = mix(b.x*b.y, .33, clamp(max(w.x, w.y)*1.6, 0., 1.));
          float h = sorte(c + fundo*7.3), h2 = sorte(c*1.7 + fundo*3.1 + 9.);
          vec3 luz = h2 > .86 ? vec3(.36, .95, .6) : h2 > .7 ? vec3(.75, .9, 1.) : vec3(1., .72, .38);
          float acesa = mix(step(.6, h), .4, clamp(max(w.x, w.y)*1.6 - .3, 0., 1.));
          // De perto a janela ganha caixilho, peitoril, cortina ou persiana e gente em casa.
          float perto = 1. - smoothstep(.015, .06, max(w.x, w.y));
          vec2 g = clamp((f - vec2(.2, .24)) / vec2(.6, .56), 0., 1.);
          float h3 = sorte(c*2.3 + fundo + 4.);
          float caixilho = max(max(step(g.x, .055), step(.945, g.x)), max(step(g.y, .05), step(.95, g.y)));
          caixilho = max(caixilho, step(abs(g.x - .5), .022));
          if (h3 > .5) caixilho = max(caixilho, step(abs(g.y - .68), .02));
          float dentro = mix(.42, 1.2, smoothstep(0., 1., g.y)) * (1. + .5*exp(-14.*dot(g - vec2(.5, .97), g - vec2(.5, .97))));
          float cortina = h3 < .38 ? smoothstep(.0, .02, abs(g.x - .5) - (.17 + h3*.7)) * (.62 + .2*sin(g.x*70.)) : 0.;
          float persiana = h3 > .38 && h3 < .56 ? step(.25 + h2*.4, g.y) * (.35 + .4*step(.45, fract(g.y*17.))) : 0.;
          float vulto = h3 > .86 ? 1. - smoothstep(.0, .03, min(length((g - vec2(.32, .5))*vec2(1., 1.15)) - .1, max(abs(g.x - .32) - .17, g.y - .36))) : 0.;
          vulto = max(vulto, h3 > .72 && h3 < .82 ? 1. - smoothstep(0., .03, length((g - vec2(.74, .2))*vec2(1., .7)) - .13 - .03*sin(atan(g.y - .2, g.x - .74)*7.)) : 0.);
          float miolo = mix(1., (1. - caixilho) * dentro * (1. - cortina*.6) * (1. - persiana) * (1. - vulto*.85), perto);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.02, .045, .045), vec3(.3, .42, .44) * mix(1., .75 + g.y*.5, perto), uDia), vidro * (1. - caixilho*perto*.75));
          totalEmissiveRadiance += vidro * acesa * luz * (.35 + h2*.75) * (1. - uDia*.93) * miolo;
          // Peitoril, linha das lajes e escorrido de chuva na parede.
          float peitoril = step(.16, f.x) * step(f.x, .84) * smoothstep(.185, .19, f.y) * (1. - smoothstep(.232, .237, f.y));
          float laje = 1. - smoothstep(.018, .026, abs(f.y - .03));
          float mancha = sorte(floor(vec2(q.x*24., c.y))) * smoothstep(.0, .19, f.y) * (1. - step(.19, f.y)) * step(.2, f.x) * step(f.x, .8);
          diffuseColor.rgb *= 1. + perto * (peitoril*.45 - laje*.28 - mancha*.16);
        }`);
  };
  return mat;
}

export function criaMateriais() {
  const pad = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    ferro: pad({ roughness: 0.45, metalness: 0.75 }),
    tinta: pad({ roughness: 0.55, metalness: 0.05 }),
    latao: pad({ roughness: 0.28, metalness: 1, side: THREE.DoubleSide }),
    fosco: pad({ roughness: 0.92 }),
    vidro: pad({ roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }),
    aceso: new THREE.MeshBasicMaterial({ vertexColors: true }),
    predio: comJanelas(pad({ roughness: 0.85 })),
  };
}

/** Texto aceso, num plano com a proporção do texto. */
export function letreiro(txt: string, altura: number, cor: string, forca = 1.6, peso = 700) {
  const medida = document.createElement('canvas').getContext('2d')!;
  medida.font = `${peso} 150px ${FONTE}`;
  const l = Math.ceil(medida.measureText(txt).width + 40);
  const t = tela(l, 192, (c) => {
    c.font = `${peso} 150px ${FONTE}`;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.fillText(txt, l / 2, 104);
  });
  const mat = new THREE.MeshBasicMaterial({ map: t, color: forte(cor, forca), transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry((altura * l) / 192, altura), mat);
  m.userData.largura = (altura * l) / 192;
  return m;
}

/** Tela acesa com uma imagem, recortada para caber na proporção pedida. */
export function monitor(tex: THREE.Texture | undefined, l: number, a: number, brilho = 1) {
  const g = new THREE.PlaneGeometry(l, a);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex ?? null, color: forte('#ffffff', tex ? brilho : 0.05) }));
  if (tex) {
    const img = tex.image as { width: number; height: number };
    const p = img.width / img.height, q = l / a, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      if (p > q) uv.setX(i, uv.getX(i) * (q / p));
      else uv.setY(i, 1 - (1 - uv.getY(i)) * (p / q));
    }
  }
  return m;
}

/** Placa desenhada em canvas, que pode ser redesenhada. */
export function placa(l: number, a: number, px: number, desenha: (c: CanvasRenderingContext2D, l: number, a: number) => void, brilho = 1) {
  const t = tela(Math.round(l * px), Math.round(a * px), desenha);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: t, color: forte('#ffffff', brilho) }));
  const c = t.image as HTMLCanvasElement;
  return Object.assign(m, { refaz: () => { desenha(c.getContext('2d')!, c.width, c.height); t.needsUpdate = true; } });
}

export interface Sala {
  l: number;
  a: number;
  p: number;
  parede: string;
  lado?: string;
  piso: string;
  fachada: string;
  /** Altura do que existe em cima da loja. */
  cima: number;
}
/** Loja aberta para a calçada: caixa sem a parede da frente, com marquise e andar de cima. */
export function sala(M: Montador, { l, a, p, parede, lado = parede, piso, fachada, cima }: Sala) {
  M.poe('fosco', caixa(l, a, 0.2), parede, [0, a / 2, -p]);
  for (const s of [-1, 1]) {
    M.poe('fosco', caixa(0.2, a, p), lado, [(s * l) / 2, a / 2, -p / 2]);
    M.poe('tinta', caixaR(0.55, a + 0.1, 0.6, 0.05), fachada, [s * (l / 2 + 0.08), a / 2, 0]);
  }
  M.poe('tinta', caixa(l, 0.1, p + 0.3), piso, [0, 0, -p / 2 + 0.1]);
  M.poe('fosco', caixa(l, 0.2, p), lado, [0, a + 0.1, -p / 2]);
  M.poe('tinta', caixaR(l + 0.75, 1.15, 0.5, 0.05), fachada, [0, a + 0.62, 0.05]);
  M.poe('ferro', caixaR(l + 0.9, 0.1, 1.1, 0.03), '#2b3a34', [0, a + 0.02, 0.4]);
  if (cima > 0) M.poe('predio', caixa(l + 0.6, cima, p), fachada, [0, a + 1.2 + cima / 2, -p / 2 - 0.15]);
  if (cima > 0) M.poe('tinta', caixaR(l + 0.8, 0.22, p + 0.3, 0.04), fachada, [0, a + 1.3 + cima, -p / 2 - 0.1]);
}

/** Ponto de apoio para um portal que não coincide com nenhuma malha. */
export function ancora(pai: THREE.Object3D, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) {
  const no = new THREE.Object3D();
  no.position.set(...p);
  no.rotation.set(...r);
  pai.add(no);
  return no;
}
