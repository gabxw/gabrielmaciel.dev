// Pintura (cena HDR, brilho em pirâmide, composição) e percurso de câmera,
// trazidos do projeto Insônia.
import * as THREE from 'three';
import type { P3 } from './modelagem';

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const passe = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader, depthTest: false, depthWrite: false, ...extra });

const PORTAL = 0.7;

export class Pintor {
  readonly u: Record<string, THREE.IUniform>;
  readonly cena: THREE.WebGLRenderTarget;
  /** O outro lado de um portal, em resolução menor: só aparece com a câmera correndo. */
  readonly portal: THREE.WebGLRenderTarget;
  /** Parte do alvo que é usada: muda a nitidez a cada quadro sem realocar nada. */
  fracao = 1;
  private niveis: THREE.WebGLRenderTarget[];
  private tri: THREE.Mesh;
  private palco = new THREE.Scene();
  private cam = new THREE.Camera();
  private desce: THREE.ShaderMaterial;
  private sobe: THREE.ShaderMaterial;
  private final: THREE.ShaderMaterial;
  private r: THREE.WebGLRenderer;

  constructor(renderer: THREE.WebGLRenderer, amostras = 4) {
    this.r = renderer;
    this.cena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: amostras });
    this.portal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
    this.niveis = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.tri = new THREE.Mesh(g);
    this.tri.frustumCulled = false;
    this.palco.add(this.tri);
    const px = () => ({ value: new THREE.Vector2() });
    this.desce = passe({ t: { value: null }, px: px(), corte: { value: 0 }, f: { value: 1 } }, /* glsl */ `
      uniform sampler2D t; uniform vec2 px; uniform float corte, f; varying vec2 vUv;
      vec3 a(vec2 o){ vec3 c = min(texture2D(t, min(vUv*f + o*px, vec2(f) - px*.5)).rgb, vec3(24.));
        if(corte > 0.){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(corte*.7, corte*1.6, l) / (1. + l*.12); } return c; }
      void main(){ vec3 c = a(vec2(0.))*4. + a(vec2(1.)) + a(vec2(-1.)) + a(vec2(1.,-1.)) + a(vec2(-1.,1.)); gl_FragColor = vec4(c/8., 1.); }`);
    this.sobe = passe({ t: { value: null }, px: px() }, /* glsl */ `
      uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      #define a(x,y) texture2D(t, vUv+vec2(x,y)*px).rgb
      void main(){ vec3 c = a(-2.,0.)+a(2.,0.)+a(0.,2.)+a(0.,-2.)+2.*(a(1.,1.)+a(-1.,1.)+a(1.,-1.)+a(-1.,-1.)); gl_FragColor = vec4(c/12.*.85, 1.); }`,
      { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.u = {
      tCena: { value: this.cena.texture }, tBrilho: { value: this.niveis[0].texture },
      brilho: { value: 0.55 }, exposicao: { value: 1 }, travessia: { value: 0 }, tempo: { value: 0 },
      aspecto: { value: 1 }, vinheta: { value: 0.45 }, veu: { value: 0 }, corVeu: { value: new THREE.Vector3() },
      f: { value: 1 }, rastro: { value: new THREE.Vector3() }, meioPx: { value: new THREE.Vector2() },
    };
    this.final = passe(this.u, /* glsl */ `
      uniform sampler2D tCena, tBrilho; uniform float brilho, exposicao, travessia, tempo, aspecto, vinheta, veu, f; uniform vec3 corVeu, rastro; uniform vec2 meioPx; varying vec2 vUv;
      vec3 le(vec2 p){ return texture2D(tCena, clamp(p*f, meioPx, vec2(f) - meioPx)).rgb; }
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      vec3 neutro(vec3 c){ // tom neutro (Khronos PBR): preserva as cores da paleta
        const float ini = .8 - .04, des = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25*x*x : .04; c -= o;
        float p = max(c.r, max(c.g, c.b)); if(p < ini) return c; float d = 1. - ini; float n = 1. - d*d/(p + d - ini); c *= n/p;
        float g = 1. - 1./(des*(p - n) + 1.); return mix(c, vec3(n), g); }
      vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c, vec3(0.)), vec3(1./2.4)) - .055, step(.0031308, c)); }
      void main(){
        vec2 c = vUv - .5; float r2 = dot(c*vec2(aspecto, 1.), c*vec2(aspecto, 1.));
        vec2 desv = c * r2 * (.002 + travessia*.03);
        vec3 k = vec3(le(vUv - desv).r, le(vUv).g, le(vUv + desv).b);
        vec2 v = rastro.xy + c*rastro.z; // borrão do movimento da câmera, só durante o voo
        if(dot(v, v) > 1e-6){
          float z = h21(gl_FragCoord.xy) - .5;
          for(int i = 0; i < 8; i++) k += min(le(vUv + v*((float(i) + z)/7. - .5)), vec3(6.));
          k /= 9.;
        }
        k += texture2D(tBrilho, vUv).rgb * brilho;
        k *= exposicao * (1. - vinheta * smoothstep(.12, 1.1, r2));
        k = srgb(neutro(k));
        k += (h21(gl_FragCoord.xy + fract(tempo)*vec2(91.7, 37.3)) - .5) * .022;
        gl_FragColor = vec4(mix(k, corVeu, veu), 1.);
      }`);
  }

  tamanho(l: number, a: number) {
    this.cena.setSize(l, a);
    this.portal.setSize(Math.ceil(l * PORTAL), Math.ceil(a * PORTAL));
    this.u.aspecto.value = l / a;
    this.u.meioPx.value.set(0.5 / l, 0.5 / a);
    let x = l, y = a;
    for (const n of this.niveis) {
      x = Math.max(2, x >> 1);
      y = Math.max(2, y >> 1);
      n.setSize(x, y);
    }
  }

  private quadro(mat: THREE.ShaderMaterial, alvo: THREE.WebGLRenderTarget | null) {
    this.tri.material = mat;
    this.r.setRenderTarget(alvo);
    this.r.render(this.palco, this.cam);
  }

  /** Desenha num alvo só a parte usada dele; do portal, só o retângulo pedido. */
  private desenha(alvo: THREE.WebGLRenderTarget, fracao: number, cena: THREE.Scene, camera: THREE.Camera, so?: Retangulo) {
    const l = Math.round(alvo.width * fracao), a = Math.round(alvo.height * fracao);
    alvo.viewport.set(0, 0, l, a);
    alvo.scissor.set(...(so ?? ([0, 0, l, a] as const)));
    alvo.scissorTest = true;
    this.r.setRenderTarget(alvo);
    this.r.render(cena, camera);
  }

  /** Parte usada do alvo do portal. */
  get fracaoPortal() {
    return Math.min(1, this.fracao / PORTAL);
  }

  pintaPortal(cena: THREE.Scene, camera: THREE.Camera, so: Retangulo) {
    this.desenha(this.portal, this.fracaoPortal, cena, camera, so);
  }

  pinta(cena: THREE.Scene, camera: THREE.Camera) {
    const { r, niveis } = this;
    this.desenha(this.cena, this.fracao, cena, camera);
    this.u.f.value = this.fracao;
    let fonte = this.cena;
    niveis.forEach((n, i) => {
      this.desce.uniforms.t.value = fonte.texture;
      this.desce.uniforms.px.value.set(1 / fonte.width, 1 / fonte.height);
      this.desce.uniforms.corte.value = i ? 0 : 0.95;
      this.desce.uniforms.f.value = i ? 1 : this.fracao;
      this.quadro(this.desce, n);
      fonte = n;
    });
    r.autoClear = false;
    for (let i = niveis.length - 1; i > 0; i--) {
      this.sobe.uniforms.t.value = niveis[i].texture;
      this.sobe.uniforms.px.value.set(0.5 / niveis[i].width, 0.5 / niveis[i].height);
      this.quadro(this.sobe, niveis[i - 1]);
    }
    r.autoClear = true;
    this.quadro(this.final, null);
  }
}

export type Retangulo = [number, number, number, number];

export interface Chave {
  t: number;
  p: P3;
  olhar: P3;
  fov?: number;
  /** Quanto a imagem anda na tela, de -1 a 1: abre espaço para o texto. */
  desvio?: [number, number];
}

/** Hermite cúbico em posição, orientação e lente. */
export class Percurso {
  readonly desvio: [number, number] = [0, 0];
  private k: { t: number; v: number[]; tan: number[] }[];

  /** solto: parte e chega em movimento, para quem já suaviza o tempo por fora. */
  constructor(chaves: Chave[], solto = false) {
    let ant: THREE.Quaternion | null = null;
    this.k = chaves.map((c) => {
      const p = new THREE.Vector3(...c.p);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, new THREE.Vector3(...c.olhar), new THREE.Vector3(0, 1, 0)));
      if (ant && ant.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      ant = q;
      return { t: c.t, v: [p.x, p.y, p.z, q.x, q.y, q.z, q.w, c.fov ?? 44, c.desvio?.[0] ?? 0, c.desvio?.[1] ?? 0], tan: [] };
    });
    const k = this.k;
    k.forEach((c, i) => {
      const a = k[i - 1], b = k[i + 1];
      // Nas pontas a câmera chega e parte parada.
      c.tan = c.v.map((_, j) => {
        if (!a || !b) return solto ? (0.55 * (a ? c.v[j] - a.v[j] : b.v[j] - c.v[j])) / (a ? c.t - a.t : b.t - c.t) : 0;
        const d0 = (c.v[j] - a.v[j]) / (c.t - a.t), d1 = (b.v[j] - c.v[j]) / (b.t - c.t);
        // Inclinação sem passar do ponto: se a direção inverte, para ali.
        return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
      });
    });
  }

  em(u: number, camera: THREE.PerspectiveCamera) {
    const k = this.k, o: number[] = [];
    let i = 0;
    while (i < k.length - 2 && u > k[i + 1].t) i++;
    const a = k[i], b = k[i + 1], h = b.t - a.t, s = Math.min(1, Math.max(0, (u - a.t) / h)), s2 = s * s, s3 = s2 * s;
    for (let j = 0; j < 10; j++) o[j] = (2 * s3 - 3 * s2 + 1) * a.v[j] + (s3 - 2 * s2 + s) * h * a.tan[j] + (3 * s2 - 2 * s3) * b.v[j] + (s3 - s2) * h * b.tan[j];
    camera.position.set(o[0], o[1], o[2]);
    camera.quaternion.set(o[3], o[4], o[5], o[6]).normalize();
    camera.fov = o[7];
    this.desvio[0] = o[8];
    this.desvio[1] = o[9];
  }
}
