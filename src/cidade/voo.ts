// Voo entre as paradas no celular em pé. Parte dos trechos é voo livre; na outra parte a câmera entra
// por uma tela, uma lente, uma lâmpada, e sai no lugar seguinte. A técnica do portal vem do projeto Insônia:
// a moldura mostra o que uma câmera virtual vê do outro lado e, quando ela cobre a imagem toda, as duas trocam.
import * as THREE from 'three';
import { Percurso, type Chave, type Retangulo } from '../viagem/motor';
import { limita, mistura, suave } from '../viagem/roteiro';
import type { Porta } from './base';
import type { Cena } from './rota';

const TIPOS = { tela: 0, vidro: 1, papel: 2 };
const FOV_PORTAL = 62;

interface Pose { p: THREE.Vector3; q: THREE.Quaternion; fov: number; desvio: [number, number]; longe: number }
interface Trecho {
  livre?: Percurso;
  porta?: Porta;
  malha?: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Por onde a câmera sai no destino. */
  saida?: Pose;
}

const cima = new THREE.Vector3(0, 1, 0);
const pose = (c: { p: Chave['p']; olhar: Chave['olhar']; fov?: number; desvio?: [number, number] }): Pose => {
  const p = new THREE.Vector3(...c.p), o = new THREE.Vector3(...c.olhar);
  return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, o, cima)), fov: c.fov ?? 60, desvio: c.desvio ?? [0, 0], longe: p.distanceTo(o) };
};
const hermite = (o: THREE.Vector3, a: THREE.Vector3, ma: THREE.Vector3, b: THREE.Vector3, mb: THREE.Vector3, s: number) => {
  const s2 = s * s, s3 = s2 * s;
  return o.set(0, 0, 0).addScaledVector(a, 2 * s3 - 3 * s2 + 1).addScaledVector(ma, s3 - 2 * s2 + s).addScaledVector(b, 3 * s2 - 2 * s3).addScaledVector(mb, s3 - s2);
};

function superficie({ l, a, disco, tipo, cor }: Porta) {
  const g = disco ? new THREE.CircleGeometry(l / 2, 48) : new THREE.PlaneGeometry(l, a);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    defines: { TIPO: TIPOS[tipo], ...(disco ? { DISCO: '' } : {}) },
    uniforms: {
      tDest: { value: null }, res: { value: new THREE.Vector2(1, 1) }, usa: { value: 1 }, revela: { value: 0 }, tempo: { value: 0 }, longe: { value: 1 },
      meio: { value: new THREE.Vector2(l / 2, a / 2) }, cor: { value: new THREE.Color(cor ?? '#4ade80') },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDest; uniform vec2 res, meio; uniform float revela, tempo, longe, usa; uniform vec3 cor; varying vec2 vP;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      vec4 la(vec2 p){ return texture2D(tDest, clamp(p, .002, .998) * usa); }
      void main(){
        vec2 s = gl_FragCoord.xy / res, q = vP / meio; float r = revela, m, borda;
        #ifdef DISCO
          float raio = length(q);
          borda = smoothstep(.7, 1., raio);
        #else
          borda = smoothstep(.86, 1., max(abs(q.x), abs(q.y)));
        #endif
        #if TIPO == 0
          float lin = floor(q.y*70.), salto = h21(vec2(lin, floor(tempo*20.)));
          s.x += (salto - .5) * .06 * (1. - r) * step(.55, salto);
          float sep = .004 * (1. - r);
          vec3 d = vec3(la(s + vec2(sep, 0.)).r, la(s).g, la(s - vec2(sep, 0.)).b);
          d *= mix(1., .78 + .3*sin(q.y*260.), longe * .7);
          d += cor * .12 * longe;
          m = smoothstep(0., .5, r*1.5 - h21(vec2(lin, 3.))*.5);
        #elif TIPO == 1
          s += q * dot(q, q) * .07 * longe;
          vec3 d = la(s).rgb;
          d += cor * (borda*1.4 + .16) * longe;
          m = smoothstep(0., .6, r*1.6 - length(q)*.6);
        #else
          float fibra = vn(q*vec2(26., 40.));
          s += (vec2(fibra, vn(q*31. + 9.)) - .5) * .03 * (1. - r);
          vec3 d = la(s).rgb * mix(1., .86 + .2*fibra, longe);
          m = smoothstep(0., .35, r*1.35 - fibra*.35);
        #endif
        gl_FragColor = vec4(d, m);
      }`,
  }));
  m.visible = false;
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

const _c = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _plano = new THREE.Plane(), _clip = new THREE.Vector4(), _k = new THREE.Vector4();

/** Corta o que existe entre a câmera virtual e a saída (plano próximo oblíquo). */
function cortaAntes(cam: THREE.PerspectiveCamera, ponto: THREE.Vector3, frente: THREE.Vector3) {
  if (frente.dot(_s.copy(ponto).sub(cam.position)) < cam.near * 1.5) return;
  _plano.setFromNormalAndCoplanarPoint(frente, ponto).applyMatrix4(cam.matrixWorldInverse);
  _clip.set(_plano.normal.x, _plano.normal.y, _plano.normal.z, _plano.constant);
  const e = cam.projectionMatrix.elements;
  _k.set((Math.sign(_clip.x) + e[8]) / e[0], (Math.sign(_clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  _clip.multiplyScalar(2 / _clip.dot(_k));
  e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1; e[14] = _clip.w;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

export class Voo {
  readonly virtual = new THREE.PerspectiveCamera(60, 1, 0.1, 420);
  /** Moldura à vista neste quadro: antes da cena é preciso desenhar o destino pela câmera virtual. */
  malha: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  /** Muda quando a câmera troca de lado: o rastro do movimento não pode comparar os dois lados. */
  lado = 0;
  private cenas: Pose[];
  private trechos: Trecho[];

  constructor(cenas: Cena[], portas: Record<string, Porta>, cena: THREE.Scene) {
    this.cenas = cenas.map(pose);
    this.trechos = cenas.slice(0, -1).map((c, i) => {
      const prox = cenas[i + 1];
      if (!c.porta) return { livre: new Percurso([{ ...c, t: 0 }, ...(c.via ?? []), { ...prox, t: 1 }], true) };
      const porta = portas[c.porta];
      if (!porta || !prox.entra) throw new Error(`Portal incompleto: ${c.porta}`);
      const malha = superficie(porta);
      cena.add(malha);
      return { porta, malha, saida: pose({ ...prox, ...prox.entra }) };
    });
  }

  /** Põe a câmera no ponto S do passeio (inteiro = parada). subida: quanto do desvio vertical vale nesta tela. */
  em(S: number, tempo: number, camera: THREE.PerspectiveCamera, subida: number, gira: (c: THREE.Camera) => void) {
    const i = Math.min(this.trechos.length - 1, Math.max(0, Math.floor(S))), t = limita(S - i), de = this.cenas[i], ate = this.cenas[i + 1], tr = this.trechos[i];
    for (const x of this.trechos) if (x.malha) x.malha.visible = false;
    this.malha = null;
    let dx = 0, dy = 0, lado = i * 2;
    camera.near = 0.1;

    if (tr.livre) {
      tr.livre.em(t, camera);
      [dx, dy] = tr.livre.desvio;
    } else {
      const { no, l, a, disco } = tr.porta!, B = tr.saida!;
      no.updateWorldMatrix(true, false);
      no.matrixWorld.decompose(_c, _q, _s);
      _n.set(0, 0, 1).applyQuaternion(_q);
      const vaiA = de.p.distanceTo(_c) * 1.5, vaiB = ate.p.distanceTo(B.p) * 1.5, u = t * 2;
      if (t < 0.5) {
        hermite(camera.position, de.p, _a.copy(_c).sub(de.p).multiplyScalar(0.5), _c, _b.copy(_n).multiplyScalar(-vaiA), u);
        camera.quaternion.slerpQuaternions(de.q, _q, suave(0, 0.86, u));
      } else {
        _v.set(0, 0, -1).applyQuaternion(B.q);
        hermite(camera.position, B.p, _a.copy(_v).multiplyScalar(vaiB), ate.p, _b.copy(ate.p).sub(B.p).multiplyScalar(0.35), u - 1);
        camera.quaternion.slerpQuaternions(B.q, ate.q, suave(0.1, 1, u - 1));
        lado++;
      }
      const meio = suave(0.06, 0.42, t) * (1 - suave(0.58, 0.96, t)), k = t < 0.5 ? de : ate;
      camera.fov = mistura(k.fov, FOV_PORTAL, meio);
      dx = mistura(k.desvio[0], 0, meio);
      dy = mistura(k.desvio[1], 0, meio);
      if (t < 0.5 && t > 0) {
        const tg = Math.tan((camera.fov * Math.PI) / 360), cobre = disco ? l / 2 / (tg * Math.hypot(1, camera.aspect)) : Math.min(l / 2 / (tg * camera.aspect), a / 2 / tg);
        const troca = cobre * 0.5, d = _v.copy(camera.position).sub(_c).dot(_n), escala = vaiB / vaiA;
        const vira = (c: THREE.PerspectiveCamera) => {
          _qi.copy(_q).invert();
          _qc.copy(camera.quaternion);
          c.position.copy(camera.position).sub(_c).applyQuaternion(_qi).multiplyScalar(escala).applyQuaternion(B.q).add(B.p);
          c.quaternion.copy(B.q).multiply(_qi).multiply(_qc);
        };
        if (d <= troca) {
          // A moldura já cobre a imagem inteira: passa para o outro lado sem ninguém ver.
          vira(camera);
          lado++;
        } else {
          const m = tr.malha!, x = this.virtual, un = m.material.uniforms;
          camera.near = Math.min(0.1, troca * 0.5);
          gira(camera);
          vira(x);
          x.fov = camera.fov;
          x.aspect = camera.aspect;
          this.projeta(x, dx, dy * subida);
          cortaAntes(x, B.p, _v.set(0, 0, -1).applyQuaternion(B.q));
          m.matrixAutoUpdate = false;
          m.matrix.compose(_c, _q, _s.set(1, 1, 1));
          m.matrixWorldNeedsUpdate = true;
          m.visible = true;
          un.revela.value = suave(0.03, 0.24, t);
          un.longe.value = suave(1, 4, d / cobre);
          un.tempo.value = tempo;
          this.malha = m;
          this.lado = lado;
          this.projeta(camera, dx, dy * subida);
          return;
        }
      }
    }
    // Parada, a câmera respira em volta do assunto; no meio do voo, não.
    const r = 1 - suave(0, 0.3, Math.min(t, 1 - t)), alvo = t < 0.5 ? de : ate;
    if (r > 0) {
      const x = Math.sin(tempo * 0.34) * 0.035 * r, y = Math.sin(tempo * 0.27 + 1) * 0.014 * r;
      camera.translateX(x * alvo.longe);
      camera.translateY(y * alvo.longe);
      camera.rotateY(Math.atan(x));
      camera.rotateX(-Math.atan(y));
    }
    gira(camera);
    this.lado = lado;
    this.projeta(camera, dx, dy * subida);
  }

  private projeta(c: THREE.PerspectiveCamera, dx: number, dy: number) {
    c.updateProjectionMatrix();
    c.projectionMatrix.elements[8] = -dx;
    c.projectionMatrix.elements[9] = -dy;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld();
  }
}

/** Retângulo da moldura na imagem, em pixels: fora dele o destino não precisa ser desenhado. */
export function recorte(camera: THREE.Camera, malha: THREE.Mesh, l: number, a: number): Retangulo | null {
  if (!malha.geometry.boundingBox) malha.geometry.computeBoundingBox();
  const { min, max } = malha.geometry.boundingBox!;
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  for (let i = 0; i < 4; i++) {
    _v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, 0).applyMatrix4(malha.matrix).applyMatrix4(camera.matrixWorldInverse);
    if (_v.z > -0.02) return [0, 0, l, a];
    _v.applyMatrix4(camera.projectionMatrix);
    x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
  }
  x0 = Math.max(x0, -1); y0 = Math.max(y0, -1); x1 = Math.min(x1, 1); y1 = Math.min(y1, 1);
  if (x1 <= x0 || y1 <= y0) return null;
  const px = Math.max(0, Math.floor((x0 / 2 + 0.5) * l) - 12), py = Math.max(0, Math.floor((y0 / 2 + 0.5) * a) - 12);
  return [px, py, Math.min(l - px, Math.ceil(((x1 - x0) / 2) * l) + 24), Math.min(a - py, Math.ceil(((y1 - y0) / 2) * a) + 24)];
}
