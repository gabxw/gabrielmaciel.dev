// O que cerca os lugares: céu, serra, calçadão, prédios, rua e o fio verde que liga tudo.
import * as THREE from 'three';
import { Montador, V, caixa, caixaR, cilindro, esfera, mistura, tela, torno, tubo, type P3 } from '../viagem/modelagem';
import { VERDE, forte, respira, uDia, type Kit, type Luz } from './base';

const cor = (h: string) => new THREE.Color(h);

function ceu() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uDia, uTempo: { value: 0 },
      n0: { value: cor('#040a0d') }, n1: { value: cor('#0b2522') }, n2: { value: cor('#2c6b58') },
      d0: { value: cor('#6fb1bd') }, d1: { value: cor('#bfe0d8') }, d2: { value: cor('#f6eed6') },
    },
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: /* glsl */ `
      uniform float uDia, uTempo; uniform vec3 n0, n1, n2, d0, d1, d2; varying vec3 vD;
      float h31(vec3 p){ p = fract(p*vec3(.1031, .103, .0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      void main(){
        vec3 d = normalize(vD); float y = max(d.y, 0.);
        vec3 noite = mix(n2, n1, smoothstep(0., .2, y)); noite = mix(noite, n0, smoothstep(.14, .7, y));
        noite += vec3(.55, .26, .1) * exp(-y*16.) * .35;
        vec3 c = floor(d*170.), f = fract(d*170.) - .5; float h = h31(c);
        float brilho = step(.9935, h) * smoothstep(.42, .0, length(f)) * smoothstep(.04, .3, y);
        noite += brilho * (1.2 + 1.2*sin(uTempo*(1. + h*3.) + h*90.)) * vec3(.85, 1., .95);
        vec3 lua = normalize(vec3(.34, .36, -.87)); float a = dot(d, lua);
        noite += smoothstep(.99925, .99945, a) * vec3(1.7, 1.75, 1.55) + pow(max(a, 0.), 380.) * vec3(.2, .34, .3);
        vec3 dia = mix(d2, d1, smoothstep(0., .22, y)); dia = mix(dia, d0, smoothstep(.15, .8, y));
        vec3 sol = normalize(vec3(-.5, .42, -.76)); float s = dot(d, sol);
        dia += pow(max(s, 0.), 900.) * vec3(2.2, 1.9, 1.3) + pow(max(s, 0.), 12.) * vec3(.2, .15, .06);
        gl_FragColor = vec4(mix(noite, dia, uDia), 1.);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const c = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), m);
  c.renderOrder = -10;
  c.frustumCulled = false;
  return c;
}

function serra(z: number, alto: number, semente: number) {
  const n = 160, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = mistura(-260, 340, i / n);
    const y = alto * (0.55 + 0.26 * Math.sin(x * 0.017 + semente) + 0.13 * Math.sin(x * 0.047 + semente * 2.3) + 0.05 * Math.sin(x * 0.15 + semente));
    pos.push(x, -4, z, x, y, z);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false }));
}

/** Trechos ocupados pelos lugares na linha da calçada. O resto vira prédio comum. */
export const OCUPADO: [number, number][] = [[-49.5, -38.5], [-30.5, -17.5], [-14, -4], [-2, 8], [16, 61], [65, 80], [82, 134]];

export async function criaCenario(cena: THREE.Scene, k: Kit) {
  const { r, MAT } = k;
  const luzes: Luz[] = [];
  const abobada = ceu();
  const serras = [serra(-150, 44, 2.1), serra(-125, 26, 5.4)];
  cena.add(abobada, ...serras);

  /* calçadão com a onda da Pampulha */
  const pedra = tela(1024, 512, (c, l, a) => {
    c.fillStyle = '#b9beb4';
    c.fillRect(0, 0, l, a);
    c.fillStyle = '#4d5a53';
    for (let k2 = 0; k2 < 2; k2++) {
      c.beginPath();
      const y0 = 64 + k2 * 256;
      c.moveTo(0, y0);
      for (let x = 0; x <= l; x += 8) c.lineTo(x, y0 + Math.sin((x / l) * Math.PI * 4) * 56);
      for (let x = l; x >= 0; x -= 8) c.lineTo(x, y0 + 122 + Math.sin((x / l) * Math.PI * 4) * 56);
      c.fill();
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(20,28,24,.2)' : 'rgba(255,255,255,.14)';
      c.fillRect(Math.floor(r() * 128) * 8, Math.floor(r() * 64) * 8, 7, 7);
    }
  }, [28, 2]);
  const calcada = new THREE.Mesh(new THREE.PlaneGeometry(230, 12), new THREE.MeshStandardMaterial({ map: pedra, roughness: 0.5, metalness: 0.12 }));
  calcada.rotation.x = -Math.PI / 2;
  calcada.position.set(35, 0, 6);
  calcada.receiveShadow = true;
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(640, 420), new THREE.MeshStandardMaterial({ color: '#24322b', roughness: 0.95 }));
  terra.rotation.x = -Math.PI / 2;
  terra.position.set(35, -0.16, 0);
  const rua = new THREE.Mesh(new THREE.PlaneGeometry(420, 9), new THREE.MeshStandardMaterial({ color: '#2a312e', roughness: 0.38, metalness: 0.2 }));
  rua.rotation.x = -Math.PI / 2;
  rua.position.set(35, -0.1, 16.6);
  rua.receiveShadow = true;
  cena.add(calcada, terra, rua);

  await respira();
  /* prédios: a linha da calçada, o fundo e o outro lado do parque */
  const tons = ['#6d8478', '#8c9c8d', '#a89c84', '#56695f', '#b7b09c', '#74807f', '#9a7f6b'];
  const blocos: { p: P3; t: P3; c: string }[] = [];
  const livre = (x: number) => !OCUPADO.some(([a, b]) => x > a - 0.2 && x < b + 0.2);
  for (let x = -76.5; x < 140; ) {
    const l = r.de([4.5, 6, 6, 7.5]);
    if (livre(x) && livre(x + l) && livre(x + l / 2)) {
      const h = 5.7 + Math.floor(r() ** 1.6 * 9) * 1.9;
      blocos.push({ p: [x + l / 2, h / 2, -4.2], t: [l - 0.25, h, 8], c: r.de(tons) });
      x += l;
    } else x += 0.75;
  }
  const n = k.leve ? 190 : 320;
  for (let i = 0; i < n; i++) {
    const frente = i % 4 === 0;
    const z = frente ? r.entre(40, 110) : -r.entre(15, 112);
    const l = 4.5 + Math.floor(r() * 5) * 1.5, h = 7.6 + Math.floor(r() ** 1.9 * (frente ? 12 : 20)) * 1.9;
    blocos.push({ p: [Math.round(r.entre(-150, 200) / 1.5) * 1.5, h / 2, z], t: [l, h, 4.5 + Math.floor(r() * 4) * 1.5], c: r.de(tons) });
  }
  const gBloco = caixa(1, 1, 1);
  const matBloco = MAT.predio.clone();
  matBloco.onBeforeCompile = MAT.predio.onBeforeCompile;
  matBloco.vertexColors = false;
  const predios = new THREE.InstancedMesh(gBloco, matBloco, blocos.length);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  blocos.forEach((b, i) => {
    predios.setMatrixAt(i, m4.compose(V(...b.p), q0, V(...b.t)));
    predios.setColorAt(i, cor(b.c));
  });
  predios.castShadow = predios.receiveShadow = true;
  predios.frustumCulled = false;
  cena.add(predios);

  await respira();
  /* caixas d'água, antenas, postes, árvores e bancos */
  const M = new Montador();
  for (const b of blocos) {
    const topo = b.t[1];
    if (b.p[2] < -60 || b.p[2] > 60) continue;
    if (r() < 0.6) M.poe('fosco', cilindro(0.7, 0.7, 1.2, 12), '#7f9aa3', [b.p[0] + r.entre(-1, 1), topo + 0.6, b.p[2] + r.entre(-1, 1)]);
    if (r() < 0.35) M.poe('ferro', cilindro(0.04, 0.05, 4, 6), '#3c4a44', [b.p[0], topo + 2, b.p[2]]);
    if (r() < 0.2 && topo > 24) M.poe('aceso', esfera(0.16, 8, 6), forte('#ff4a3a', 3), [b.p[0], topo + 4.1, b.p[2]]);
  }
  for (const x of [-53, -34, -15.5, -3, 12, 63.3, 81, 95]) {
    M.poe('ferro', cilindro(0.06, 0.1, 5.2, 10), '#2d3d36', [x, 2.6, 2.2]);
    M.poe('ferro', tubo([[x, 5.1, 2.2], [x, 5.6, 2.5], [x, 5.6, 3.3]], 0.05, 12, 8), '#2d3d36');
    M.poe('tinta', torno([[0.05, 0.3], [0.3, 0.05], [0.34, 0]], 20), '#1f4a3a', [x, 5.35, 3.35]);
    M.poe('aceso', esfera(0.15, 12, 8), forte('#ffdca6', 5), [x, 5.33, 3.35]);
    luzes.push({ p: [x, 4.7, 3.5], cor: '#ffd29a', forca: 26, alcance: 12 });
  }
  const copa = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < (k.leve ? 34 : 60); i++) {
    const x = -70 + i * (k.leve ? 6 : 3.4) + r.entre(-1, 1), z = r.entre(23, 36), h = r.entre(1.6, 3);
    M.poe('fosco', cilindro(0.12, 0.2, h, 7), '#5a4636', [x, h / 2, z]);
    for (let j = 0; j < 3; j++) M.poe('fosco', copa, r.de(['#2f6b4a', '#3b7d52', '#27583f']), [x + r.entre(-0.8, 0.8), h + r.entre(0.2, 1.3), z + r.entre(-0.8, 0.8)], [r(), r(), r()], r.entre(0.9, 1.5));
  }
  for (const x of [-36, -16, 10, 13.5, 63]) {
    M.poe('tinta', caixaR(1.9, 0.08, 0.5, 0.03), '#7d5a3c', [x, 0.48, 1.2]);
    M.poe('tinta', caixaR(1.9, 0.4, 0.07, 0.03), '#7d5a3c', [x, 0.82, 0.96], [-0.15, 0, 0]);
    for (const s of [-0.75, 0.75]) M.poe('ferro', caixa(0.08, 0.46, 0.44), '#2d3d36', [x + s, 0.23, 1.2]);
  }
  M.monta(cena, MAT);

  await respira();
  /* Igrejinha da Pampulha, atrás do mirante */
  const arcos = new Montador();
  arcos.em([119, 0, -15], [0, 0.18, 0], 1, () => {
    const abobadas: [number, number, number][] = [[0, 3.4, 5.6], [5.2, 1.9, 3.1], [8.6, 1.6, 2.6], [-4.9, 1.7, 2.8]];
    for (const [x, l, a] of abobadas) {
      const f = new THREE.Shape();
      f.moveTo(-l, 0);
      for (let i = 1; i <= 20; i++) { const u = -1 + i / 10; f.lineTo(u * l, a * (1 - u * u)); }
      arcos.poe('fosco', new THREE.ExtrudeGeometry(f, { depth: 7, bevelEnabled: false }), '#e6ebe4', [x, 0, -7]);
      const v = new THREE.Shape();
      v.moveTo(-l * 0.86, 0);
      for (let i = 1; i <= 20; i++) { const u = -1 + i / 10; v.lineTo(u * l * 0.86, a * 0.88 * (1 - u * u)); }
      arcos.poe('fosco', new THREE.ShapeGeometry(v), '#3f7fa8', [x, 0, 0.02]);
    }
    arcos.poe('fosco', torno([[0.35, 0], [0.75, 9.5], [0, 9.5]], 16), '#dfe5dd', [-9.4, 0, -2]);
  });
  arcos.monta(cena, MAT);

  /* carros na avenida: faróis indo e voltando */
  const carros = new THREE.InstancedMesh(caixaR(3.4, 1, 1.5, 0.35, 3), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.5 }), 12);
  const farois = new THREE.InstancedMesh(esfera(0.16, 8, 6), new THREE.MeshBasicMaterial(), 48);
  const frota = Array.from({ length: 12 }, (_, i) => ({ x: -90 + i * 21 + r() * 8, v: r.entre(7, 11) * (i % 2 ? 1 : -1), z: i % 2 ? 14.6 : 18.6 }));
  frota.forEach((c, i) => {
    carros.setColorAt(i, cor(r.de(['#c9d3cc', '#33433c', '#2f7d57', '#8a2f2a', '#d8c9a4'])));
    for (let j = 0; j < 4; j++) farois.setColorAt(i * 4 + j, forte(j < 2 ? '#fff0cf' : '#ff3324', j < 2 ? 5 : 3));
  });
  carros.frustumCulled = farois.frustumCulled = false;
  cena.add(carros, farois);

  /* o fio: sai do computador do quarto e corre pela calçada até o orelhão */
  const pontos: P3[] = [[-44.2, 9.9, -4.2], [-41.4, 9.15, -3.2], [-40.75, 9.12, -0.4], [-40.6, 8.4, 0.34], [-40.6, 1.2, 0.34], [-40.2, 0.06, 1.3], [-37, 0.05, 1.75]];
  for (let x = -30; x <= 96; x += 6) pontos.push([x, 0.05, 1.75 + Math.sin(x * 0.35) * 0.12]);
  pontos.push([98.6, 0.05, 1.4], [99.7, 0.05, -0.2], [100, 0.4, -1.05], [100, 1.35, -1.1]);
  const curvaFio = new THREE.CatmullRomCurve3(pontos.map((p) => V(...p)), false, 'centripetal');
  const matFio = new THREE.ShaderMaterial({
    uniforms: { uTempo: { value: 0 }, uAte: { value: 0 }, uCor: { value: cor(VERDE) }, uDia },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform float uTempo, uAte, uDia; uniform vec3 uCor; varying vec2 vUv;
      void main(){
        float passou = 1. - smoothstep(uAte, uAte + .012, vUv.x);
        float pulso = pow(.5 + .5*sin(vUv.x*260. - uTempo*4.), 14.);
        gl_FragColor = vec4(uCor * mix(.35 + pulso*1.4, 1.9 + pulso*3., passou) * mix(1., .75, uDia), 1.);
      }`,
  });
  const fio = new THREE.Mesh(new THREE.TubeGeometry(curvaFio, 620, 0.045, 6), matFio);
  fio.frustumCulled = false;
  cena.add(fio);

  const _p = new THREE.Vector3(), umx = V(1, 1, 1);
  return {
    luzes,
    /** Comprimento relativo do fio no ponto mais perto de um x da calçada. */
    fioEm(x: number) {
      let melhor = 0, d = 1e9;
      for (let i = 0; i <= 200; i++) {
        curvaFio.getPointAt(i / 200, _p);
        const e = Math.abs(_p.x - x) + (_p.y > 1 ? 1.5 : 0);
        if (e < d) { d = e; melhor = i / 200; }
      }
      return melhor;
    },
    anima(tempo: number, dt: number, camera: THREE.Camera, fioAte: number) {
      abobada.position.copy(camera.position);
      (abobada.material as THREE.ShaderMaterial).uniforms.uTempo.value = tempo;
      matFio.uniforms.uTempo.value = tempo;
      matFio.uniforms.uAte.value = fioAte;
      frota.forEach((c, i) => {
        c.x += c.v * dt;
        if (c.x > 170) c.x = -100;
        if (c.x < -100) c.x = 170;
        carros.setMatrixAt(i, m4.compose(V(c.x, 0.5, c.z), q0, umx));
        const s = Math.sign(c.v);
        for (let j = 0; j < 4; j++) farois.setMatrixAt(i * 4 + j, m4.compose(V(c.x + (j < 2 ? 1.65 : -1.65) * s, 0.55, c.z + (j % 2 ? 0.5 : -0.5)), q0, umx));
      });
      carros.instanceMatrix.needsUpdate = farois.instanceMatrix.needsUpdate = true;
    },
    tinge(d: number) {
      (serras[0].material as THREE.MeshBasicMaterial).color.lerpColors(cor('#143a33'), cor('#a9c9bf'), d);
      (serras[1].material as THREE.MeshBasicMaterial).color.lerpColors(cor('#0b231e'), cor('#7da892'), d);
    },
  };
}
