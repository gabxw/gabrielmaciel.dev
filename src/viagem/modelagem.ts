// Utilitários de modelagem por código, trazidos do projeto Insônia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { limita, mistura } from './roteiro';

export type P3 = [number, number, number];
export type Cor = THREE.ColorRepresentation;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Sorteio com semente: a cena é sempre a mesma, em qualquer máquina. */
export function sorteio(semente: number) {
  let s = semente | 0;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(r, { entre: (a: number, b: number) => a + (b - a) * r(), de: <T>(l: T[]) => l[Math.floor(r() * l.length)] });
}

export function matriz(p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1) {
  const esc = typeof s === 'number' ? V(s, s, s) : V(...s);
  return new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), esc);
}

/** Junta muitas peças em poucas malhas: uma por material, com a cor no vértice. */
export class Montador {
  private baldes: Record<string, THREE.BufferGeometry[]> = {};
  private m = new THREE.Matrix4();

  em(p: P3, r: P3, s: number | P3, fn: () => void) {
    const antes = this.m.clone();
    this.m.multiply(matriz(p, r, s));
    fn();
    this.m = antes;
    return this;
  }

  poe(balde: string, geo: THREE.BufferGeometry, cor: Cor, p?: P3, r?: P3, s?: number | P3) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const k = new THREE.Color(cor);
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) k.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.applyMatrix4(matriz(p, r, s));
    g.applyMatrix4(this.m);
    (this.baldes[balde] ??= []).push(g);
    return this;
  }

  monta(pai: THREE.Object3D, materiais: Record<string, THREE.Material>, sombra = true) {
    for (const [nome, lista] of Object.entries(this.baldes)) {
      const malha = new THREE.Mesh(mergeGeometries(lista, false)!, materiais[nome]);
      const opaca = !materiais[nome].transparent && !(materiais[nome] instanceof THREE.MeshBasicMaterial);
      malha.name = nome;
      malha.castShadow = sombra && opaca;
      malha.receiveShadow = sombra;
      pai.add(malha);
      lista.forEach((g) => g.dispose());
    }
    this.baldes = {};
    return pai;
  }
}

export const caixa = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const caixaR = (x: number, y: number, z: number, r = 0.02, s = 2) => new RoundedBoxGeometry(x, y, z, s, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
export const cilindro = (r1: number, r2: number, h: number, s = 24, aberto = false) => new THREE.CylinderGeometry(r1, r2, h, s, 1, aberto);
export const esfera = (r: number, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export const rosca = (R: number, r: number, a = 10, b = 40, arco = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arco);
export const torno = (pts: [number, number][], s = 32) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), s);
export const curva = (pts: P3[]) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
export const tubo = (pts: P3[], r: number, s = 24, rad = 10) => new THREE.TubeGeometry(curva(pts), s, r, rad);
export function perfil(pts: [number, number][], prof: number, chanfro = 0) {
  const f = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y)));
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: Math.max(prof - chanfro * 2, 0.0001), bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelOffset: -chanfro, bevelSegments: 2 });
  g.translate(0, 0, -prof / 2 + chanfro);
  return g;
}

/* SDF para malha (surface nets): formas orgânicas sem costura. */
export const elipsoide = (x: number, y: number, z: number, c: P3, r: P3) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const une = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export function malhaSDF(f: (x: number, y: number, z: number) => number, min: P3, max: P3, n: number) {
  const tam = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const d = Math.max(...tam) / n;
  const [nx, ny, nz] = tam.map((t) => Math.ceil(t / d) + 1);
  const em = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const g = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[em(i, j, k)] = f(min[0] + i * d, min[1] + j * d, min[2] + k * d);
  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const arestas = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const val = new Float32Array(8), e = d * 0.5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let dentro = 0;
    for (let c = 0; c < 8; c++) { val[c] = g[em(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; if (val[c] < 0) dentro++; }
    if (dentro === 0 || dentro === 8) continue;
    let sx = 0, sy = 0, sz = 0, q = 0;
    for (const [a, b] of arestas) {
      if (val[a] < 0 === val[b] < 0) continue;
      const t = val[a] / (val[a] - val[b]);
      sx += mistura(a & 1, b & 1, t); sy += mistura((a >> 1) & 1, (b >> 1) & 1, t); sz += mistura((a >> 2) & 1, (b >> 2) & 1, t); q++;
    }
    const x = min[0] + (i + sx / q) * d, y = min[1] + (j + sy / q) * d, z = min[2] + (k + sz / q) * d;
    vert[em(i, j, k)] = pos.length / 3;
    pos.push(x, y, z);
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), m = Math.hypot(gx, gy, gz) || 1;
    nor.push(gx / m, gy / m, gz / m);
  }
  const quad = (a: number, b: number, c: number, dd: number, frente: boolean) => (frente ? idx.push(a, b, c, a, c, dd) : idx.push(a, c, b, a, dd, c));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = g[em(i, j, k)] < 0;
    if (a !== g[em(i + 1, j, k)] < 0) quad(vert[em(i, j - 1, k - 1)], vert[em(i, j, k - 1)], vert[em(i, j, k)], vert[em(i, j - 1, k)], a);
    if (a !== g[em(i, j + 1, k)] < 0) quad(vert[em(i - 1, j, k - 1)], vert[em(i - 1, j, k)], vert[em(i, j, k)], vert[em(i, j, k - 1)], a);
    if (a !== g[em(i, j, k + 1)] < 0) quad(vert[em(i - 1, j - 1, k)], vert[em(i, j - 1, k)], vert[em(i, j, k)], vert[em(i - 1, j, k)], a);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

export function tela(l: number, a: number, desenha: (c: CanvasRenderingContext2D, l: number, a: number) => void, repete?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = a;
  desenha(c.getContext('2d')!, l, a);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repete) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repete);
  }
  return t;
}

/** Ambiente para reflexos: painéis acesos numa sala escura. */
export function ambiente(renderer: THREE.WebGLRenderer, fundo: Cor, paineis: [Cor, number, P3, [number, number]][]) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(fundo);
  for (const [cor, forca, p, t] of paineis) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...t), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    cena.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(cena, 0.03, 0.1, 100);
  pm.dispose();
  return rt.texture;
}

export { limita, mistura };
