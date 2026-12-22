// A forja: o FlowForge como oficina. Cada pedido é um lingote em brasa.
// Prensa = API, arquivo e estante = PostgreSQL e outbox, esteira = RabbitMQ,
// bigornas = workers, boca = destino externo.
import * as THREE from 'three';
import { Montador, V, ambiente, caixa, caixaR, cilindro, curva, elipsoide, esfera, limita, malhaSDF, mistura, perfil, rosca, sorteio, tela, torno, tubo, une, type P3 } from './modelagem';
import { suave, type Lugar, type Peca, type Quadro } from './roteiro';
import { ETAPAS } from './simulacao';

export interface TextosForja {
  fila: string;
  seu: string;
  recusado: string;
}

const FONTE = '"Bricolage Grotesque Variable", system-ui, sans-serif';
const BRASA = new THREE.Color('#ff6410');
const VERDE = new THREE.Color('#4ade80');
const FRIO = new THREE.Color('#a9bcff');
const BRANCO = new THREE.Color('#ffffff');
const forte = (c: THREE.ColorRepresentation, k: number) => new THREE.Color(c).multiplyScalar(k);

// Lugares da oficina.
const PRENSA = V(-7.2, 1.13, 0);
const ESTANTE = V(-3.6, 0, -1.4);
const ESTEIRA = { de: -1.75, ate: 3.35, y: 1.13, z: 0.2 };
const BIGORNA = [V(5.3, 1.13, -2.05), V(5.3, 1.13, 1.75)];
export const BOCA = V(10.4, 2.4, 0);
const ENTRADA = curva([[-10.6, 7.4, -0.9], [-10.1, 4.6, -0.7], [-9.2, 2.4, -0.3], [-8.2, 1.42, 0], [-7.2, 1.13, 0]]);
const DEVOLVE = curva([[-7.2, 1.13, 0], [-7.9, 1.05, 0.95], [-9.1, 0.7, 1.7], [-10.6, 0.34, 2.1]]);
const nicho = (i: number) => V(ESTANTE.x + ((i % 3) - 1) * 0.84, 0.98 + (2 - Math.floor(i / 3)) * 0.68, ESTANTE.z + 0.1);

const _a = new THREE.Vector3();
function lugarEm(l: Lugar, saida: THREE.Vector3) {
  switch (l.onde) {
    case 'entrada': return ENTRADA.getPoint(l.t ** 1.35, saida);
    case 'devolve': return DEVOLVE.getPoint(suave(0.1, 0.8, l.t), saida);
    case 'nicho': return saida.copy(nicho(l.i));
    case 'esteira': return saida.set(mistura(ESTEIRA.de, ESTEIRA.ate, l.t), ESTEIRA.y, ESTEIRA.z);
    case 'bigorna': return saida.copy(BIGORNA[l.i]);
    case 'saida': {
      saida.copy(BIGORNA[l.i]).lerp(_a.copy(BOCA).setX(BOCA.x + 1.2), l.t);
      saida.y += Math.sin(l.t * Math.PI) * 0.9;
      return saida;
    }
  }
}

/** Calha: meia-cana ao longo de uma curva. */
function calha(c: THREE.CatmullRomCurve3, r: number, de = 0, ate = 1, n = 40) {
  const pos: number[] = [], idx: number[] = [], m = 9, p = V(0, 0, 0), t = V(0, 0, 0), lado = V(0, 0, 0), alto = V(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const u = mistura(de, ate, i / n);
    c.getPoint(u, p);
    c.getTangent(u, t);
    lado.crossVectors(t, V(0, 1, 0)).normalize();
    alto.crossVectors(lado, t);
    for (let j = 0; j <= m; j++) {
      const a = Math.PI + (j / m) * Math.PI;
      pos.push(p.x + (lado.x * Math.cos(a) + alto.x * Math.sin(a)) * r, p.y + 0.12 + (lado.y * Math.cos(a) + alto.y * Math.sin(a)) * r, p.z + (lado.z * Math.cos(a) + alto.z * Math.sin(a)) * r);
      if (i && j) {
        const v = i * (m + 1) + j;
        idx.push(v, v - 1, v - m - 1, v - 1, v - m - 2, v - m - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function letreiro(txt: string, altura: number, cor: string, forca: number) {
  let prop = 1;
  const t = tela(1024, 192, (c, l, a) => {
    c.font = `700 150px ${FONTE}`;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    prop = Math.min(l, c.measureText(txt).width + 40) / a;
    c.fillStyle = '#fff';
    c.fillText(txt, l / 2, a / 2 + 8);
  });
  t.repeat.x = (prop * 192) / 1024;
  t.offset.x = (1 - t.repeat.x) / 2;
  const mat = new THREE.MeshBasicMaterial({ map: t, color: forte(cor, forca), transparent: true, depthWrite: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(altura * prop, altura), mat);
}

function etiqueta(txt: string, fundo: string, cor: string, altura: number) {
  let prop = 1;
  const medida = document.createElement('canvas').getContext('2d')!;
  medida.font = `700 64px ${FONTE}`;
  const l = Math.ceil(medida.measureText(txt).width + 64);
  prop = l / 120;
  const t = tela(l, 120, (c) => {
    c.fillStyle = fundo;
    c.beginPath();
    c.roundRect(2, 2, l - 4, 92, 46);
    c.moveTo(l / 2 - 16, 92);
    c.lineTo(l / 2, 118);
    c.lineTo(l / 2 + 16, 92);
    c.fill();
    c.fillStyle = cor;
    c.font = `700 64px ${FONTE}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(txt, l / 2, 52);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(altura * prop, altura, 1);
  s.renderOrder = 20;
  return s;
}

interface PecaViva {
  grupo: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  marcas: THREE.Mesh[];
  carimbo: THREE.Mesh;
  seu: THREE.Sprite;
  duvida: THREE.Sprite;
  id: string | null;
  lugar: string;
  de: THREE.Vector3;
  salto: number;
  marcasAntes: number;
  brilho: number;
}

// Monta em pedaços, devolvendo a vez ao navegador entre um e outro.
const respira = () => new Promise((ok) => setTimeout(ok));

export async function criaForja(renderer: THREE.WebGLRenderer, textos: TextosForja, opcoes: { corPagina: THREE.Color; leve: boolean; diorama?: boolean }) {
  // Diorama: a mesma oficina como interior de uma loja da cidade, sem luz, céu nem paredes laterais próprias.
  const loja = !!opcoes.diorama;
  const TINTA = loja ? '#1f5f48' : '#7d2f22';
  const cena = new THREE.Scene();
  const r = sorteio(2026);
  cena.background = new THREE.Color('#0d0a0c');
  cena.fog = new THREE.FogExp2('#1c1012', 0.016);
  if (!loja) cena.environment = ambiente(renderer, '#120b0c', [
    ['#ffb27a', 4.2, [7, 1, 0], [4, 5]],
    ['#8fd0dc', 3.2, [0, 5, -7], [14, 4]],
    ['#ffe6c4', 5, [-3, 7, 3], [7, 4]],
    ['#7de0a6', 1.4, [-7, 1, -3], [4, 4]],
    ['#5a3a30', 0.8, [0, -5, 0], [14, 14]],
  ]);
  cena.environmentIntensity = 0.95;

  const pad = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const MAT = {
    ferro: pad({ roughness: 0.46, metalness: 0.82 }),
    tinta: pad({ roughness: 0.5, metalness: 0.1 }),
    latao: pad({ roughness: 0.27, metalness: 1, side: THREE.DoubleSide }),
    fosco: pad({ roughness: 0.92 }),
    aceso: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const FERRO = '#4a4650', ESCURO = '#2b2830', LATAO = '#c9953f', COBRE = '#b5633a', VERDE_ARMARIO = '#1d5442', MADEIRA = '#5b3a26';
  const M = new Montador();

  /* ---- galpão ---- */
  const chapas = tela(1024, 1024, (c, l, a) => {
    c.fillStyle = '#3a3034';
    c.fillRect(0, 0, l, a);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = 44 + r() * 22;
      c.fillStyle = `rgb(${v + 10},${v},${v + 3})`;
      c.fillRect(x * 256 + 3, y * 256 + 3, 250, 250);
      for (let k = 0; k < 90; k++) {
        c.fillStyle = `rgba(${r() < 0.5 ? '18,12,12' : '120,92,78'},${r() * 0.12})`;
        c.beginPath();
        c.ellipse(x * 256 + r() * 256, y * 256 + r() * 256, 4 + r() * 46, 2 + r() * 14, r() * 3, 0, 7);
        c.fill();
      }
      c.fillStyle = '#17121499';
      for (const [px, py] of [[18, 18], [238, 18], [18, 238], [238, 238]]) { c.beginPath(); c.arc(x * 256 + px, y * 256 + py, 6, 0, 7); c.fill(); }
    }
  }, [5, 4]);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(loja ? 23 : 40, loja ? 12 : 32), new THREE.MeshStandardMaterial({ map: chapas, roughness: 0.42, metalness: 0.45 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.set(loja ? -1 : 0, loja ? 0.16 : 0, loja ? -0.5 : 8);
  chao.receiveShadow = true;
  cena.add(chao);

  await respira();
  const tijolos = tela(1024, 1024, (c, l, a) => {
    c.fillStyle = '#1d1213';
    c.fillRect(0, 0, l, a);
    for (let y = 0; y < 32; y++) for (let x = -1; x < 12; x++) {
      const v = r();
      c.fillStyle = loja ? `rgb(${50 + v * 34},${72 + v * 38},${62 + v * 32})` : `rgb(${78 + v * 46},${54 + v * 30},${48 + v * 24})`;
      c.fillRect(x * 93 + (y % 2) * 46 + 2, y * 32 + 2, 89, 28);
    }
    const g = c.createLinearGradient(0, 0, 0, a);
    g.addColorStop(0, '#0a0708aa');
    g.addColorStop(1, '#0a070800');
    c.fillStyle = g;
    c.fillRect(0, 0, l, a);
  }, [5, 2]);
  const parede = new THREE.MeshStandardMaterial({ map: tijolos, roughness: 0.95 });
  const muro = (l: number, a: number, p: P3, gira: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), parede);
    m.position.set(...p);
    m.rotation.y = gira;
    m.receiveShadow = true;
    cena.add(m);
  };
  muro(loja ? 23.4 : 26, loja ? 10.4 : 11, [loja ? -1 : -0.6, loja ? 5.2 : 5.5, -6.5], 0);
  if (!loja) muro(24, 11, [-12.4, 5.5, 5], Math.PI / 2);
  // A parede da direita tem o furo da boca.
  const direita = new THREE.Shape([[-12, -5.5], [12, -5.5], [12, 5.5], [-12, 5.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  direita.holes.push(new THREE.Path().absarc(-5, BOCA.y - 5.5, 1.24, 0, Math.PI * 2, true));
  const gDireita = new THREE.ShapeGeometry(direita, 40);
  const uvD = gDireita.attributes.uv;
  for (let i = 0; i < uvD.count; i++) uvD.setXY(i, (uvD.getX(i) + 12) / 24, (uvD.getY(i) + 5.5) / 11);
  const mDireita = new THREE.Mesh(gDireita, parede);
  mDireita.position.set(BOCA.x, 5.5, 5);
  mDireita.rotation.y = -Math.PI / 2;
  mDireita.receiveShadow = true;
  if (!loja) cena.add(mDireita);

  await respira();
  // Janelas em arco com a serra e as luzes de Belo Horizonte.
  const vista = tela(1024, 1024, (c, l, a) => {
    const g = c.createLinearGradient(0, 0, 0, a);
    g.addColorStop(0, '#0a2233'); g.addColorStop(0.5, '#1c4a5a'); g.addColorStop(0.72, '#4e7a78'); g.addColorStop(1, '#c98a5a');
    c.fillStyle = g;
    c.fillRect(0, 0, l, a);
    c.fillStyle = '#e8f4ff';
    for (let i = 0; i < 90; i++) { c.globalAlpha = 0.2 + r() * 0.7; c.fillRect(r() * l, r() * a * 0.55, 2, 2); }
    c.globalAlpha = 1;
    for (const [base, alt, cor] of [[0.7, 0.1, '#1b3a46'], [0.8, 0.12, '#0e2230']] as const) {
      c.fillStyle = cor;
      c.beginPath();
      c.moveTo(0, a);
      for (let x = 0; x <= l; x += 8) c.lineTo(x, a * (base - alt * (0.5 + 0.35 * Math.sin(x * 0.006 + base * 9) + 0.15 * Math.sin(x * 0.021 + base * 4))));
      c.lineTo(l, a);
      c.fill();
    }
    for (let i = 0; i < 420; i++) {
      const y = 0.8 + r() ** 0.7 * 0.2;
      c.fillStyle = r() < 0.75 ? '#ffc46b' : '#fff1d0';
      c.globalAlpha = 0.35 + r() * 0.65;
      c.fillRect(r() * l, a * y, 2 + r() * 3, 2 + r() * 2);
    }
    c.globalAlpha = 1;
  });
  const JANELAS = [-9.6, -5.4, -1.2, 3.0, 7.2];
  JANELAS.forEach((x, i) => {
    const f = new THREE.Shape();
    f.moveTo(-1.25, 0); f.lineTo(1.25, 0); f.lineTo(1.25, 2.1); f.absarc(0, 2.1, 1.25, 0, Math.PI); f.lineTo(-1.25, 0);
    const g = new THREE.ShapeGeometry(f, 24), uv = g.attributes.uv, pos = g.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + (pos.getX(k) + 1.25) / 2.5) / JANELAS.length, pos.getY(k) / 3.35);
    const vidro = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: vista, color: forte('#ffffff', 1.05) }));
    vidro.position.set(x, 5.1, -6.46);
    cena.add(vidro);
    M.em([x, 5.1, -6.42], [0, 0, 0], 1, () => {
      M.poe('ferro', caixa(2.8, 0.18, 0.3), ESCURO, [0, -0.06, 0.05]);
      for (const s of [-1, 1]) M.poe('ferro', caixa(0.14, 2.2, 0.2), ESCURO, [s * 1.27, 1.05, 0]);
      M.poe('ferro', rosca(1.27, 0.08, 8, 28, Math.PI), ESCURO, [0, 2.1, 0]);
      for (const dx of [-0.42, 0.42]) M.poe('ferro', caixa(0.05, 3.2, 0.06), ESCURO, [dx, 1.6, 0]);
      for (const dy of [0.7, 1.4, 2.1]) M.poe('ferro', caixa(2.5, 0.05, 0.06), ESCURO, [0, dy, 0]);
    });
  });
  // Treliças do telhado, correntes e luminárias.
  if (!loja) for (const x of [-9, -4.5, 0, 4.5, 9]) {
    M.poe('ferro', caixa(0.24, 0.3, 15), '#2a2024', [x, 9.3, 1]);
    M.poe('ferro', caixa(0.16, 0.2, 15), '#2a2024', [x, 8.4, 1]);
    for (let k = 0; k < 9; k++) M.poe('ferro', caixa(0.08, 1.25, 0.08), '#2a2024', [x, 8.85, -5.6 + k * 1.65], [k % 2 ? 0.8 : -0.8, 0, 0]);
  }
  for (const x of [-7.2, -3.6, 0.9, 5.4]) {
    M.poe('ferro', cilindro(0.015, 0.015, 2.7, 6), ESCURO, [x, 7.1, 0.6]);
    M.poe('tinta', torno([[0.07, 0.42], [0.12, 0.36], [0.2, 0.26], [0.52, 0.03], [0.55, 0]], 28), '#21463c', [x, 5.4, 0.6]);
    M.poe('aceso', esfera(0.13), forte('#ffd8a0', 7), [x, 5.46, 0.6]);
  }

  await respira();
  /* ---- API: a prensa ---- */
  M.em([PRENSA.x, 0, 0], [0, 0, 0], 1, () => {
    M.poe('ferro', caixaR(2.1, 0.34, 1.9, 0.05), ESCURO, [0, 0.17, 0]);
    M.poe('tinta', caixaR(1.5, 0.62, 1.4, 0.08), TINTA, [0, 0.62, 0]);
    M.poe('ferro', caixaR(1.7, 0.12, 1.5, 0.03), '#6a6570', [0, 0.95, 0]);
    for (const x of [-0.78, 0.78]) {
      M.poe('ferro', cilindro(0.13, 0.13, 2.5, 20), '#8b8792', [x, 2.2, -0.42]);
      M.poe('latao', cilindro(0.19, 0.19, 0.14, 20), LATAO, [x, 1.08, -0.42]);
      M.poe('latao', cilindro(0.19, 0.19, 0.14, 20), LATAO, [x, 3.05, -0.42]);
    }
    M.poe('tinta', caixaR(2.2, 0.95, 1.3, 0.12, 3), TINTA, [0, 3.55, -0.1]);
    M.poe('ferro', caixaR(2.3, 0.12, 1.4, 0.04), ESCURO, [0, 4.06, -0.1]);
    for (const x of [-0.95, 0.95]) for (const y of [3.22, 3.88]) M.poe('latao', esfera(0.05, 12, 8), LATAO, [x, y, 0.56]);
    // Volante e manômetro.
    M.em([1.3, 3.5, -0.1], [0, Math.PI / 2, 0], 1, () => {
      M.poe('latao', cilindro(0.16, 0.16, 0.12, 20), LATAO, [0, 0, 0], [Math.PI / 2, 0, 0]);
    });
    M.poe('latao', tubo([[-0.7, 4.0, -0.4], [-0.7, 4.8, -0.5], [-0.2, 5.2, -1.6], [0.6, 5.2, -4.8], [1.6, 4.4, -5.4]], 0.07, 40), COBRE);
  });
  const volante = new THREE.Group();
  volante.position.set(PRENSA.x + 1.42, 3.5, -0.1);
  {
    const v = new Montador();
    v.poe('latao', rosca(0.62, 0.07, 10, 44), LATAO);
    for (let k = 0; k < 5; k++) v.poe('latao', caixa(1.2, 0.07, 0.05), LATAO, [0, 0, 0], [0, 0, (k * Math.PI) / 5]);
    const g = new THREE.Group();
    g.rotation.y = Math.PI / 2;
    v.monta(g, MAT);
    volante.add(g);
    cena.add(volante);
  }
  const embolo = new THREE.Group();
  {
    const e = new Montador();
    e.poe('ferro', cilindro(0.17, 0.17, 1.6, 22), '#b9b4bf', [0, 1.05, 0]);
    e.poe('ferro', caixaR(0.95, 0.34, 0.72, 0.05), '#56515c', [0, 0.2, 0]);
    e.poe('latao', caixaR(0.8, 0.07, 0.56, 0.02), LATAO, [0, 0.02, 0]);
    e.monta(embolo, MAT);
    embolo.position.set(PRENSA.x, 2.3, 0);
    cena.add(embolo);
  }
  const pAPI = letreiro('API', 0.62, '#ffe2b8', 1.6);
  pAPI.position.set(PRENSA.x - 0.45, 3.55, 0.58);
  const p202 = letreiro('202', 0.5, '#4ade80', 1);
  p202.position.set(PRENSA.x + 0.55, 3.55, 0.58);
  cena.add(pAPI, p202);

  // Calha de chegada e calha de devolução.
  M.poe('latao', calha(ENTRADA, 0.34, 0, 0.86, 60), COBRE);
  for (const u of [0.12, 0.4, 0.66, 0.84]) {
    const p = ENTRADA.getPoint(u);
    M.poe('ferro', caixa(0.1, p.y, 0.1), ESCURO, [p.x, p.y / 2 - 0.15, p.z - 0.4]);
    M.poe('ferro', caixa(0.1, 0.1, 0.8), ESCURO, [p.x, p.y - 0.26, p.z]);
  }
  M.poe('latao', calha(DEVOLVE, 0.32, 0.3, 1, 24), '#8d8a92');
  M.poe('ferro', caixaR(1.2, 0.42, 1.0, 0.05), ESCURO, [-10.9, 0.12, 2.2], [0, 0.25, 0]);

  await respira();
  /* ---- PostgreSQL: o arquivo de 18 gavetas, uma por tabela ---- */
  const COLS = 6, LINHAS = 3, GL = 1.2, GA = 1.12, ARM = V(-2.6, 0, -5.55);
  M.em([ARM.x, 0, ARM.z], [0, 0, 0], 1, () => {
    const l = COLS * GL + 0.5, a = LINHAS * GA + 0.6;
    M.poe('tinta', caixaR(l, a, 1.3, 0.06), '#123529', [0, a / 2, -0.1]);
    M.poe('latao', caixaR(l + 0.2, 0.14, 1.5, 0.04), LATAO, [0, a + 0.05, -0.08]);
    M.poe('ferro', caixaR(l + 0.2, 0.24, 1.5, 0.04), ESCURO, [0, 0.12, -0.08]);
    for (let c = 0; c <= COLS; c++) M.poe('latao', cilindro(0.045, 0.045, a - 0.3, 12), LATAO, [(c - COLS / 2) * GL, a / 2, 0.56]);
  });
  const gavetas = Array.from({ length: COLS * LINHAS }, (_, i) => {
    const g = new THREE.Group(), m = new Montador();
    m.poe('tinta', caixaR(GL - 0.12, GA - 0.1, 0.1, 0.035), VERDE_ARMARIO, [0, 0, 0.02]);
    m.poe('tinta', caixaR(GL - 0.34, GA - 0.36, 0.06, 0.03), '#27694f', [0, 0, 0.06]);
    m.poe('tinta', caixa(GL - 0.2, GA - 0.22, 0.9), '#0f2b22', [0, 0, -0.46]);
    m.poe('latao', caixaR(0.42, 0.2, 0.03, 0.015), LATAO, [0, 0.14, 0.1]);
    m.poe('fosco', caixa(0.34, 0.13, 0.01), '#e9dfc8', [0, 0.14, 0.121]);
    m.poe('latao', rosca(0.11, 0.022, 8, 20, Math.PI), LATAO, [0, -0.16, 0.12], [0.5, 0, Math.PI]);
    m.monta(g, MAT);
    const c = i % COLS, l = Math.floor(i / COLS);
    g.position.set(ARM.x + (c - (COLS - 1) / 2) * GL, 0.55 + GA / 2 + (LINHAS - 1 - l) * GA - 0.12, ARM.z + 0.56);
    cena.add(g);
    return { g, z: g.position.z, abre: 0 };
  });
  const lampadas = new THREE.InstancedMesh(esfera(0.045, 12, 8), new THREE.MeshBasicMaterial(), gavetas.length);
  const _m = new THREE.Matrix4();
  const _c = new THREE.Color();
  gavetas.forEach((g, i) => {
    lampadas.setMatrixAt(i, _m.makeTranslation(g.g.position.x + GL * 0.36, g.g.position.y + GA * 0.3, g.z + 0.12));
    lampadas.setColorAt(i, _c.set('#0f3f28'));
  });
  cena.add(lampadas);
  const pPG = letreiro('PostgreSQL', 0.56, '#bdf5d2', 1.7);
  pPG.position.set(ARM.x, 4.42, ARM.z + 0.7);
  cena.add(pPG);

  await respira();
  /* ---- outbox: a estante com nove nichos ---- */
  M.em([ESTANTE.x, 0, ESTANTE.z], [0, 0, 0], 1, () => {
    for (const x of [-1.3, -0.42, 0.42, 1.3]) M.poe('tinta', caixaR(0.07, 2.2, 0.8, 0.02), MADEIRA, [x, 1.75, 0]);
    for (const y of [0.76, 1.44, 2.12, 2.8]) M.poe('tinta', caixaR(2.7, 0.07, 0.86, 0.02), '#6d4630', [0, y, 0]);
    M.poe('fosco', caixa(2.6, 2.05, 0.04), '#1a2a22', [0, 1.78, -0.38]);
    for (let i = 0; i < 9; i++) M.poe('aceso', caixa(0.66, 0.025, 0.02), forte('#4ade80', 1.5), [((i % 3) - 1) * 0.84, 1.38 + Math.floor(i / 3) * 0.68, -0.34]);
    for (const x of [-1.2, 1.2]) for (const z of [-0.32, 0.32]) M.poe('ferro', caixa(0.1, 0.78, 0.1), ESCURO, [x, 0.38, z]);
    for (const x of [-0.9, 0, 0.9]) M.poe('latao', tubo([[x, 2.84, -0.2], [x, 3.3, -0.3], [x, 3.42, -1.2], [x, 3.0, -3.4]], 0.05, 26, 8), COBRE);
  });
  const pOut = letreiro('Outbox', 0.42, '#bdf5d2', 1.7);
  pOut.position.set(ESTANTE.x, 3.1, ESTANTE.z + 0.45);
  cena.add(pOut);

  await respira();
  /* ---- RabbitMQ: a esteira, o pórtico e o coelho ---- */
  const meio = (ESTEIRA.de + ESTEIRA.ate) / 2, comp = ESTEIRA.ate - ESTEIRA.de + 0.5;
  const lona = tela(512, 128, (c, l, a) => {
    c.fillStyle = '#2a2529';
    c.fillRect(0, 0, l, a);
    c.fillStyle = '#5a4a44';
    for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 16, a);
    c.fillStyle = '#d9912f';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 128 + 52, 40); c.lineTo(i * 128 + 82, 64); c.lineTo(i * 128 + 52, 88); c.fill(); }
  }, [comp / 2.4, 1]);
  const correia = new THREE.Mesh(caixa(comp, 0.05, 0.78), new THREE.MeshStandardMaterial({ map: lona, roughness: 0.8 }));
  correia.position.set(meio, 0.975, ESTEIRA.z);
  correia.receiveShadow = true;
  cena.add(correia);
  M.em([meio, 0, ESTEIRA.z], [0, 0, 0], 1, () => {
    for (const z of [-0.46, 0.46]) M.poe('tinta', caixaR(comp + 0.1, 0.24, 0.09, 0.03), '#b9791f', [0, 0.9, z]);
    for (let i = 0; i < 5; i++) for (const z of [-0.42, 0.42]) M.poe('ferro', caixa(0.12, 0.82, 0.12), ESCURO, [mistura(-comp / 2 + 0.3, comp / 2 - 0.3, i / 4), 0.41, z]);
    // Pórtico
    // Um poste só, atrás: a frente fica livre para ver a peça passar.
    M.poe('ferro', caixaR(0.24, 2.6, 0.2, 0.03), FERRO, [0, 1.3, -0.78]);
    M.poe('ferro', caixaR(0.36, 0.2, 1.75, 0.04), FERRO, [0, 2.62, -0.06]);
    M.poe('ferro', perfil([[0, 0], [0.7, 0.62], [0, 0.62]], 0.1, 0.01), FERRO, [0, 1.92, -0.7], [0, -Math.PI / 2, 0]);
    M.poe('tinta', caixaR(2.5, 0.66, 0.14, 0.05), '#4a2c18', [0, 2.4, 0.86]);
    M.poe('latao', caixaR(2.58, 0.06, 0.18, 0.02), LATAO, [0, 2.75, 0.86]);
    M.poe('tinta', caixaR(0.9, 0.6, 0.7, 0.08), TINTA, [-1.5, 0.42, 0]);
    M.poe('latao', cilindro(0.2, 0.2, 0.4, 20), LATAO, [-1.5, 0.42, 0.5], [Math.PI / 2, 0, 0]);
  });
  const roletes = [-comp / 2, comp / 2].map((x) => {
    const g = new THREE.Group(), m = new Montador();
    m.poe('ferro', cilindro(0.15, 0.15, 0.86, 20), '#8b8792', [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-0.5, 0.5]) for (let k = 0; k < 3; k++) m.poe('latao', caixa(0.26, 0.05, 0.03), LATAO, [0, 0, z], [0, 0, (k * Math.PI) / 3]);
    m.monta(g, MAT);
    g.position.set(meio + x, 0.86, ESTEIRA.z);
    cena.add(g);
    return g;
  });
  const pFila = letreiro(textos.fila, 0.46, '#ffd9a0', 1.5);
  pFila.position.set(meio - 0.16, 2.4, ESTEIRA.z + 0.945);
  cena.add(pFila);
  const farol = new THREE.Mesh(esfera(0.11), new THREE.MeshBasicMaterial());
  farol.position.set(meio + 1.02, 2.4, ESTEIRA.z + 0.96);
  cena.add(farol);
  await respira();
  const coelho = new THREE.Group();
  const orelhas: THREE.Group[] = [];
  {
    const corpo = malhaSDF((x, y, z) => {
      let d = elipsoide(x, y, z, [0, 0.36, 0], [0.34, 0.38, 0.3]);
      d = une(d, elipsoide(x, y, z, [0.24, 0.8, 0], [0.24, 0.21, 0.2]), 0.12);
      d = une(d, elipsoide(x, y, z, [0.43, 0.75, 0], [0.09, 0.08, 0.1]), 0.08);
      d = une(d, elipsoide(x, y, z, [-0.36, 0.22, 0], [0.12, 0.12, 0.12]), 0.05);
      for (const s of [-1, 1]) {
        d = une(d, elipsoide(x, y, z, [-0.02, 0.18, s * 0.24], [0.26, 0.2, 0.13]), 0.06);
        d = une(d, elipsoide(x, y, z, [0.2, 0.06, s * 0.2], [0.22, 0.07, 0.09]), 0.05);
        d = une(d, elipsoide(x, y, z, [0.26, 0.2, s * 0.12], [0.07, 0.2, 0.07]), 0.05);
      }
      return d;
    }, [-0.6, -0.08, -0.5], [0.62, 1.12, 0.5], 44);
    const bronze = new THREE.MeshStandardMaterial({ color: LATAO, roughness: 0.3, metalness: 1 });
    const c = new THREE.Mesh(corpo, bronze);
    c.castShadow = true;
    coelho.add(c);
    for (const s of [-1, 1]) {
      const o = new THREE.Group();
      const m = new THREE.Mesh(esfera(1, 16, 12), bronze);
      m.scale.set(0.055, 0.3, 0.085);
      m.position.y = 0.26;
      m.castShadow = true;
      o.add(m);
      o.position.set(0.16, 0.95, s * 0.09);
      coelho.add(o);
      orelhas.push(o);
      const olho = new THREE.Mesh(esfera(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: '#120805' }));
      olho.position.set(0.37, 0.84, s * 0.155);
      coelho.add(olho);
    }
    coelho.position.set(meio, 2.72, ESTEIRA.z);
    coelho.rotation.y = -0.7;
    coelho.scale.setScalar(0.86);
    cena.add(coelho);
  }

  await respira();
  /* ---- workers: bigornas e martelos ---- */
  const perfilBigorna = perfil([[-0.95, 0.3], [-0.5, 0.36], [-0.46, 0.42], [0.62, 0.42], [0.62, 0.22], [0.3, 0.14], [0.22, -0.12], [0.42, -0.26], [0.42, -0.4], [-0.42, -0.4], [-0.42, -0.26], [-0.22, -0.12], [-0.28, 0.12], [-0.6, 0.2]], 0.52, 0.03);
  const bracos = BIGORNA.map((b, i) => {
    M.em([b.x, 0, b.z], [0, 0, 0], 1, () => {
      M.poe('fosco', cilindro(0.55, 0.62, 0.58, 22), MADEIRA, [0, 0.29, 0]);
      for (const y of [0.14, 0.46]) M.poe('ferro', cilindro(0.61, 0.62, 0.07, 22, true), ESCURO, [0, y, 0]);
      M.poe('ferro', perfilBigorna, '#6d6874', [0, 0.58, 0]);
      M.poe('ferro', caixaR(1.1, 0.22, 1.1, 0.05), ESCURO, [1.85, 0.11, 0]);
      M.poe('tinta', caixaR(0.5, 1.9, 0.62, 0.08), '#1f4d5a', [1.85, 1.1, 0]);
      M.poe('latao', caixaR(0.56, 0.08, 0.68, 0.02), LATAO, [1.85, 1.6, 0]);
      M.poe('ferro', caixa(0.09, 1.3, 0.09), ESCURO, [2.02, 2.6, -0.1]);
    });
    const braco = new THREE.Group(), m = new Montador();
    m.poe('latao', cilindro(0.24, 0.24, 0.72, 24), LATAO, [0, 0, 0], [Math.PI / 2, 0, 0]);
    m.poe('tinta', perfil([[0.4, -0.2], [0.55, 0.05], [0.35, 0.22], [-1.75, 0.13], [-1.75, -0.13]], 0.26, 0.03), '#d39a2d', [0, 0, 0]);
    m.poe('ferro', caixaR(0.36, 0.72, 0.42, 0.05), '#57525d', [-1.85, -0.16, 0]);
    m.poe('ferro', caixaR(0.3, 0.12, 0.36, 0.03), '#aaa5b0', [-1.85, -0.56, 0]);
    m.poe('ferro', caixaR(0.5, 0.42, 0.5, 0.06), ESCURO, [0.55, 0, 0]);
    m.monta(braco, MAT);
    braco.position.set(b.x + 1.85, 1.98, b.z);
    cena.add(braco);
    const luz = new THREE.Mesh(esfera(0.1), new THREE.MeshBasicMaterial());
    luz.position.set(b.x + 1.85, 2.32, b.z + 0.2);
    cena.add(luz);
    // Placar com a geração de quem é o dono.
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 224;
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const placar = new THREE.Mesh(caixaR(1.24, 0.87, 0.1, 0.03), MAT.ferro);
    const gPlaca = placar.geometry;
    gPlaca.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(gPlaca.attributes.position.count * 3).fill(0.05), 3));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.8), new THREE.MeshBasicMaterial({ map: tx, color: forte('#ffffff', 1.25) }));
    face.position.z = 0.056;
    placar.add(face);
    placar.position.set(b.x + 1.95, 3.5, b.z);
    placar.rotation.y = -0.3;
    cena.add(placar);
    let escrito = '';
    const escreve = (txt: string, cor: string) => {
      if (escrito === txt + cor) return;
      escrito = txt + cor;
      const g = c.getContext('2d')!;
      g.fillStyle = '#0d0b0e';
      g.fillRect(0, 0, 320, 224);
      g.fillStyle = '#f3e4c8';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `650 46px ${FONTE}`;
      g.fillText(`Worker ${i + 1}`, 160, 44);
      g.fillStyle = cor;
      g.font = `750 ${txt.length > 4 ? 62 : 118}px ${FONTE}`;
      g.fillText(txt, 160, 146, 296);
      tx.needsUpdate = true;
    };
    return { braco, luz, escreve, antes: 0.55, descendo: false, gira: 0.55, fumaca: 0 };
  });

  await respira();
  /* ---- a boca: destino externo ---- */
  M.em([BOCA.x - 0.02, BOCA.y, 0], [0, -Math.PI / 2, 0], 1, () => {
    M.poe('ferro', rosca(1.42, 0.2, 14, 56), '#5a5560');
    M.poe('latao', rosca(1.62, 0.06, 10, 56), LATAO, [0, 0, 0.06]);
    M.poe('aceso', rosca(1.25, 0.05, 10, 56), forte('#ff6a1c', 5), [0, 0, 0.02]);
    for (let k = 0; k < 16; k++) M.poe('latao', cilindro(0.07, 0.07, 0.12, 8), LATAO, [Math.cos((k * Math.PI) / 8) * 1.42, Math.sin((k * Math.PI) / 8) * 1.42, 0.2], [Math.PI / 2, 0, 0]);
  });
  // Lá fora é a própria página: o fundo da boca tem a cor dela.
  const fora = new THREE.Mesh(new THREE.CircleGeometry(loja ? 1.3 : 2.6, 40), new THREE.MeshBasicMaterial({ color: loja ? '#3a1204' : opcoes.corPagina, fog: false }));
  fora.position.set(BOCA.x + (loja ? 0.02 : 1.8), BOCA.y, 0);
  fora.rotation.y = -Math.PI / 2;
  cena.add(fora);
  if (!loja) M.em([BOCA.x + 0.9, BOCA.y, 0], [0, 0, Math.PI / 2], 1, () => M.poe('latao', cilindro(1.26, 1.26, 1.8, 40, true), '#5b2a18'));

  await respira();
  /* ---- objetos soltos ---- */
  for (let i = 0; i < 11; i++) {
    const n = i < 5 ? i : i < 9 ? i - 5 : i - 9, y = i < 5 ? 0 : i < 9 ? 1 : 2;
    M.poe('ferro', perfil([[-0.4, -0.13], [0.4, -0.13], [0.33, 0.13], [-0.33, 0.13]], 0.34, 0.02), i % 3 ? '#4b434a' : '#5c4d4a', [-0.9 + n * 0.42 + y * 0.21, 0.14 + y * 0.27, -3.4], [0, Math.PI / 2, 0]);
  }
  M.poe('ferro', torno([[0, 0], [0.3, 0], [0.38, 0.6], [0.4, 0.62], [0.36, 0.62], [0.29, 0.06], [0, 0.06]], 24), '#77727e', [3.6, 0, 2.9]);
  M.poe('fosco', cilindro(0.35, 0.35, 0.02, 24), '#0f2a33', [3.6, 0.5, 2.9]);
  for (const [x, z] of [[-11.5, 0.4], [-11.6, 4.4], [8.9, -4.6], [9.4, -3.6]] as const) {
    M.poe('tinta', torno([[0, 0], [0.42, 0], [0.47, 0.35], [0.47, 0.8], [0.42, 1.15], [0, 1.15]], 24), MADEIRA, [x, 0, z]);
    for (const y of [0.2, 0.95]) M.poe('ferro', rosca(0.455, 0.025, 6, 28), ESCURO, [x, y, z], [Math.PI / 2, 0, 0]);
  }
  await respira();
  M.monta(cena, MAT);
  await respira();

  /* ---- luz ---- */
  const chave = new THREE.DirectionalLight('#ffe9cf', 2.5);
  chave.position.set(-5, 13, 11);
  chave.target.position.set(0, 0, -1);
  chave.castShadow = true;
  chave.shadow.mapSize.setScalar(opcoes.leve ? 1024 : 2048);
  Object.assign(chave.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 32 });
  chave.shadow.bias = -0.0006;
  chave.shadow.normalBias = 0.03;
  const lua = new THREE.DirectionalLight('#7cc6da', 1.7);
  lua.position.set(-3, 7, -9);
  const luzBoca = new THREE.PointLight('#ff8f4a', 52, 14, 1.8);
  luzBoca.position.set(BOCA.x - 1.1, BOCA.y, 0);
  const luzArquivo = new THREE.PointLight('#5cf09a', 14, 7, 1.8);
  luzArquivo.position.set(ESTANTE.x, 2.6, -3.1);
  const luzPeca = new THREE.PointLight('#ffa060', 0, 5, 1.8);
  const luzGolpe = new THREE.PointLight('#ffb060', 0, 8, 1.6);
  if (!loja) cena.add(chave, chave.target, lua, luzBoca, luzArquivo, luzPeca, luzGolpe);

  await respira();
  /* ---- os lingotes ---- */
  const gLingote = perfil([[-0.33, -0.13], [0.33, -0.13], [0.27, 0.13], [-0.27, 0.13]], 0.36, 0.025);
  // Cada marca aparece em cima, onde o martelo bate, e na frente, onde a câmera vê.
  const gMarca = (() => {
    const g = new THREE.Group(), m = new Montador();
    m.poe('aceso', cilindro(0.045, 0.045, 0.012, 14), '#fff', [0, 0.132, 0]);
    m.poe('aceso', cilindro(0.032, 0.032, 0.012, 14), '#fff', [0, -0.088, 0.181], [Math.PI / 2, 0, 0]);
    m.monta(g, MAT);
    return (g.children[0] as THREE.Mesh).geometry;
  })();
  const gCarimbo = new THREE.PlaneGeometry(0.36, 0.152);
  const tCarimbo = tela(256, 108, (c) => { c.font = `800 100px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('202', 128, 60); });
  const mMarca = new THREE.MeshBasicMaterial({ color: forte('#fff0c8', 3.2) });
  const mCarimbo = new THREE.MeshBasicMaterial({ map: tCarimbo, transparent: true, color: '#2a0d04', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const vivas: PecaViva[] = Array.from({ length: 22 }, () => {
    const grupo = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: '#2c1c18', roughness: 0.6, metalness: 0.4, emissive: BRASA.clone(), emissiveIntensity: 0.95, envMapIntensity: 0.25 });
    const corpo = new THREE.Mesh(gLingote, mat);
    corpo.castShadow = true;
    const marcas = Array.from({ length: ETAPAS }, (_, k) => {
      const m = new THREE.Mesh(gMarca, mMarca);
      m.position.x = (k - 1.5) * 0.125;
      grupo.add(m);
      return m;
    });
    const carimbo = new THREE.Mesh(gCarimbo, mCarimbo);
    carimbo.position.set(0, 0.025, 0.185);
    const seu = etiqueta(textos.seu, '#4ade80', '#052e16', 0.27);
    seu.position.y = 0.42;
    const duvida = etiqueta('?', '#c9d5ff', '#141a33', 0.36);
    duvida.position.y = 0.78;
    grupo.add(corpo, carimbo, seu, duvida);
    grupo.visible = false;
    cena.add(grupo);
    return { grupo, mat, marcas, carimbo, seu, duvida, id: null, lugar: '', de: new THREE.Vector3(), salto: 1, marcasAntes: 0, brilho: 1 };
  });

  /* ---- faíscas e fumaça ---- */
  const N = opcoes.leve ? 120 : 240;
  const fPos = new Float32Array(N * 3).fill(-99), fCor = new Float32Array(N * 3), fVel = new Float32Array(N * 3), fVida = new Float32Array(N), fPeso = new Float32Array(N);
  const gFaisca = new THREE.BufferGeometry();
  gFaisca.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  gFaisca.setAttribute('color', new THREE.BufferAttribute(fCor, 3));
  const ponto = tela(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffffaa'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const faiscas = new THREE.Points(gFaisca, new THREE.PointsMaterial({ size: loja ? 0.05 : 0.09, map: ponto, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  faiscas.frustumCulled = false;
  cena.add(faiscas);
  let vez = 0;
  const solta = (p: THREE.Vector3, n: number, forca: number, peso = 9, vida = 0.7) => {
    for (let i = 0; i < n; i++) {
      const k = vez++ % N, a = Math.random() * Math.PI * 2, v = forca * (0.35 + Math.random() * 0.65);
      fPos.set([p.x, p.y, p.z], k * 3);
      fVel.set([Math.cos(a) * v, forca * (0.3 + Math.random() * 0.8), Math.sin(a) * v], k * 3);
      fVida[k] = vida * (0.5 + Math.random());
      fPeso[k] = peso;
    }
  };
  const tFumo = tela(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#cfc6c899'); g.addColorStop(1, '#cfc6c800'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const fumos = Array.from({ length: 10 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tFumo, transparent: true, opacity: 0, depthWrite: false }));
    cena.add(s);
    return { s, vida: 0 };
  });
  let vezFumo = 0;

  /* ---- quadro a quadro ---- */
  const alvo = new THREE.Vector3(), cor = new THREE.Color();
  let flash202 = 0, prensaAntes = 0, giro = 0, brasas = 0, calor = 0, passoEsteira = 0;
  const seguinte = (l: Lugar) => l.onde + ('i' in l && l.onde !== 'saida' ? l.i : '');

  // Só o pedido mais novo do visitante leva etiqueta, sempre do mesmo tamanho na tela.
  let etiquetada: string | null = null;
  const ordem = (id: string) => parseInt(id.slice(1), 10) || 0;

  function mostraPeca(p: Peca, dt: number, calmo: boolean) {
    let v = vivas.find((x) => x.id === p.id);
    const nova = !v;
    v ??= vivas.find((x) => x.id === null);
    if (!v) return null;
    const l = calmo && p.lugar.onde !== 'nicho' && p.lugar.onde !== 'bigorna' ? { ...p.lugar, t: p.lugar.onde === 'saida' || p.lugar.onde === 'devolve' ? 1 : 0.5 } : p.lugar;
    lugarEm(l as Lugar, alvo);
    const onde = seguinte(p.lugar);
    if (nova) Object.assign(v, { id: p.id, lugar: onde, salto: 1, marcasAntes: p.marcas, brilho: 1 });
    if (v.lugar !== onde) {
      // Uma gaveta do arquivo abre quando o pedido é gravado.
      if (p.lugar.onde === 'nicho') gavetas[(p.id.length * 7 + p.id.charCodeAt(p.id.length - 1) * 5) % gavetas.length].abre = 1;
      v.lugar = onde;
      v.de.copy(v.grupo.position);
      v.salto = calmo || p.lugar.onde === 'saida' || p.lugar.onde === 'devolve' ? 1 : 0;
    }
    if (p.marcas > v.marcasAntes) gavetas[(p.marcas * 5 + p.id.charCodeAt(p.id.length - 1) * 3) % gavetas.length].abre = 1;
    v.marcasAntes = p.marcas;
    v.salto = Math.min(1, v.salto + dt / 0.5);
    const k = v.salto * v.salto * (3 - 2 * v.salto);
    v.grupo.position.lerpVectors(v.de, alvo, v.salto < 1 ? k : 1);
    if (v.salto < 1) v.grupo.position.y += Math.sin(k * Math.PI) * Math.min(1.1, v.de.distanceTo(alvo) * 0.28);
    v.grupo.rotation.z = p.lugar.onde === 'entrada' && l === p.lugar ? -0.95 * (1 - suave(0.55, 0.95, p.lugar.t)) : 0;
    v.grupo.rotation.y = v.salto < 1 ? k * Math.PI : p.lugar.onde === 'saida' ? p.lugar.t * 3 : 0;
    v.grupo.visible = !(p.lugar.onde === 'saida' && p.lugar.t > 0.98) && !(p.lugar.onde === 'devolve' && p.lugar.t > 0.97);

    const meta = p.lugar.onde === 'devolve' ? 0.12 : p.lugar.onde === 'nicho' ? 0.62 : 1;
    v.brilho += (meta - v.brilho) * (1 - Math.exp(-dt * 4));
    cor.copy(p.fim === 'concluida' ? VERDE : p.fim === 'desconhecida' ? FRIO : BRASA);
    v.mat.emissive.lerp(cor, 1 - Math.exp(-dt * 8));
    v.mat.emissiveIntensity = v.brilho * (p.fim ? 0.85 : 0.95);
    v.marcas.forEach((m, i) => (m.visible = i < p.marcas));
    v.carimbo.visible = p.carimbada;
    v.seu.visible = p.id === etiquetada;
    v.duvida.visible = p.fim === 'desconhecida';
    return v;
  }

  function desenha(q: Quadro, dt: number, tempo: number, calmo: boolean, camera: THREE.PerspectiveCamera, alturaPx: number) {
    etiquetada = q.pecas.reduce<Peca | null>((m, p) => (p.sua && (!m || ordem(p.id) > ordem(m.id)) ? p : m), null)?.id ?? null;
    for (const v of vivas) if (v.id && !q.pecas.some((p) => p.id === v.id)) { v.id = null; v.grupo.visible = false; v.mat.emissive.copy(BRASA); }
    let guia: PecaViva | null = null, melhor = -1;
    for (const p of q.pecas) {
      const v = mostraPeca(p, dt, calmo);
      const nota = (p.sua ? 2 : 0) + (p.lugar.onde === 'bigorna' ? 1 : 0) + (p.lugar.onde === 'nicho' ? -0.5 : 0);
      if (v && nota > melhor) { melhor = nota; guia = v; }
      if (v && (v.seu.visible || v.duvida.visible)) {
        const porPx = (2 * camera.position.distanceTo(v.grupo.position) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / alturaPx;
        const h = 30 * porPx;
        v.seu.scale.set((v.seu.scale.x / v.seu.scale.y) * h, h, 1);
        v.duvida.scale.set((v.duvida.scale.x / v.duvida.scale.y) * h, h, 1);
        v.seu.position.y = 0.2 + h * 0.62;
        v.duvida.position.y = v.seu.visible ? v.seu.position.y + h : 0.2 + h * 0.62;
      }
    }
    if (guia) {
      luzPeca.position.lerp(_a.copy(guia.grupo.position).add(V(0, 0.45, 0.5)), 1 - Math.exp(-dt * 14));
      luzPeca.color.lerp(cor.copy(guia.mat.emissive).lerp(BRANCO, 0.3), 1 - Math.exp(-dt * 8));
    }
    luzPeca.intensity += ((guia ? 9 * guia.brilho : 0) - luzPeca.intensity) * (1 - Math.exp(-dt * 8));

    // Prensa
    embolo.position.y = mistura(2.3, 1.3, q.prensa);
    volante.rotation.x = q.prensa * 2.6;
    if (q.prensa > 0.9 && prensaAntes <= 0.9) { flash202 = 1; if (!calmo) solta(_a.copy(PRENSA).setY(1.25), 16, 2.2); }
    prensaAntes = q.prensa;
    flash202 = Math.max(0, flash202 - dt * 0.7);
    (p202.material as THREE.MeshBasicMaterial).color.copy(VERDE).multiplyScalar(0.12 + flash202 * 3.2);

    // Arquivo
    gavetas.forEach((g, i) => {
      g.abre = Math.max(0, g.abre - dt * 0.9);
      g.g.position.z = g.z + (calmo ? 0 : suave(0, 0.35, g.abre) * 0.42);
      lampadas.setMatrixAt(i, _m.makeTranslation(g.g.position.x + GL * 0.36, g.g.position.y + GA * 0.3, g.g.position.z + 0.12));
      lampadas.setColorAt(i, _c.copy(VERDE).multiplyScalar(0.14 + Math.min(1, g.abre * 2) * 4));
    });
    lampadas.instanceMatrix.needsUpdate = true;
    lampadas.instanceColor!.needsUpdate = true;

    // Esteira e coelho
    if (q.filaLigada && !calmo) { giro += dt * 5; passoEsteira += dt; }
    roletes.forEach((g) => (g.rotation.z = -giro));
    lona.offset.x = -((passoEsteira * (ESTEIRA.ate - ESTEIRA.de)) / 2.4 / 2.4) % 1;
    (farol.material as THREE.MeshBasicMaterial).color.copy(q.filaLigada ? VERDE : cor.set('#ff3b30')).multiplyScalar(q.filaLigada ? 2.6 : 3 + Math.sin(tempo * 7) * 1.6);
    orelhas.forEach((o, i) => {
      const caida = q.filaLigada ? 0 : 1;
      o.userData.c = mistura(o.userData.c ?? 0, caida, calmo ? 1 : 1 - Math.exp(-dt * 7));
      o.rotation.z = 0.28 + o.userData.c * 1.75 + (calmo ? 0 : Math.max(0, Math.sin(tempo * 1.7 + i * 2.1) - 0.93) * 3 * (1 - o.userData.c));
      o.rotation.x = (i ? 1 : -1) * (0.12 + o.userData.c * 0.5);
    });
    coelho.position.y = 2.72 + (q.filaLigada && !calmo ? Math.abs(Math.sin(tempo * 5)) * 0.018 : 0);

    // Workers
    luzGolpe.intensity *= Math.exp(-dt * 11);
    q.bracos.forEach((b, i) => {
      const v = bracos[i];
      const meta = calmo ? (b.estado === 'trabalhando' ? 0.05 : 0.6) : b.martelo;
      v.gira = b.estado === 'trabalhando' && !calmo ? meta : mistura(v.gira, meta, 1 - Math.exp(-dt * 6));
      v.braco.rotation.z = -(0.03 + v.gira * 0.62);
      if (b.estado === 'travado' && !calmo) v.braco.rotation.z += Math.sin(tempo * 43) * 0.006;
      if (b.estado === 'trabalhando' && v.descendo && b.martelo > v.antes && v.antes < 0.35 && !calmo) {
        _a.copy(BIGORNA[i]).setY(1.3);
        solta(_a, opcoes.leve ? 14 : 26, 3.1);
        luzGolpe.position.copy(_a).add(V(0, 0.5, 0.4));
        luzGolpe.intensity = 46;
      }
      v.descendo = b.martelo < v.antes;
      v.antes = b.martelo;
      const m = v.luz.material as THREE.MeshBasicMaterial;
      if (b.estado === 'travado') m.color.set('#ff3b30').multiplyScalar(calmo ? 3 : 2.4 + Math.sin(tempo * 9) * 1.8);
      else m.color.copy(VERDE).multiplyScalar(b.estado === 'trabalhando' ? 3 : 0.25);
      if (b.recusado) v.escreve(textos.recusado, '#ff7a70');
      else v.escreve(b.estado === 'livre' ? '–' : `G${b.geracao}`, b.estado === 'travado' ? '#ff7a70' : b.estado === 'livre' ? '#8a808e' : '#6ff0a2');
      if (b.estado === 'travado' && !calmo && (v.fumaca -= dt) < 0) {
        v.fumaca = 0.32;
        const f = fumos[vezFumo++ % fumos.length];
        f.vida = 1;
        f.s.position.set(BIGORNA[i].x + 1.85 + (Math.random() - 0.5) * 0.3, 2.2, BIGORNA[i].z);
      }
    });
    for (const f of fumos) {
      f.vida = Math.max(0, f.vida - dt * 0.55);
      f.s.position.y += dt * 0.9;
      f.s.scale.setScalar(0.4 + (1 - f.vida) * 1.3);
      f.s.material.opacity = f.vida * 0.5;
    }

    // Boca, brasas soltas e faíscas
    calor = 0.86 + 0.14 * Math.sin(tempo * 2.3) + 0.06 * Math.sin(tempo * 7.1);
    luzBoca.intensity = 52 * (calmo ? 0.9 : calor);
    if (!calmo && (brasas -= dt) < 0) { brasas = 0.11; solta(_a.set(BOCA.x - 0.3, BOCA.y - 0.9 + Math.random() * 0.4, (Math.random() - 0.5) * 1.8), 1, 0.7, -0.5, 2.2); }
    for (let i = 0; i < N; i++) {
      if (fVida[i] <= 0) continue;
      fVida[i] -= dt;
      fVel[i * 3 + 1] -= fPeso[i] * dt;
      for (let j = 0; j < 3; j++) fPos[i * 3 + j] += fVel[i * 3 + j] * dt;
      if (fPos[i * 3 + 1] < 0.03 && fPeso[i] > 0) { fPos[i * 3 + 1] = 0.03; fVel[i * 3 + 1] *= -0.35; }
      const k = limita(fVida[i] * 2.4);
      fCor.set([3.4 * k, 1.35 * k * k, 0.35 * k * k * k], i * 3);
      if (fVida[i] <= 0) fPos[i * 3 + 1] = -99;
    }
    gFaisca.attributes.position.needsUpdate = true;
    gFaisca.attributes.color.needsUpdate = true;
  }

  return {
    cena,
    desenha,
    pagina(c: THREE.Color) {
      (fora.material as THREE.MeshBasicMaterial).color.copy(c);
    },
  };
}
export type Forja = Awaited<ReturnType<typeof criaForja>>;
