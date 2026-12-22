// O fim da rua: a obra (ferramentas), a banca (leitura) e o orelhão no mirante (contato).
import * as THREE from 'three';
import { Montador, V, caixa, caixaR, cilindro, elipsoide, esfera, malhaSDF, rosca, tubo, une } from '../viagem/modelagem';
import { VERDE, ancora, forte, letreiro, respira, type Kit, type Lugar } from './base';

export const OBRA = 72, BANCA = 88, ORELHAO = 100;
const ESC = '#26332d';

function obra({ r, MAT, textos }: Kit): Lugar {
  const grupo = new THREE.Group(), M = new Montador();
  const trelica = (a: [number, number, number], b: [number, number, number], l: number, n: number) => {
    const de = V(...a), ate = V(...b), comp = de.distanceTo(ate);
    const g = new THREE.Matrix4().lookAt(de, ate, Math.abs(ate.y - de.y) > comp * 0.9 ? V(1, 0, 0) : V(0, 1, 0));
    const e = new THREE.Euler().setFromRotationMatrix(g), m = de.clone().lerp(ate, 0.5);
    M.em([m.x, m.y, m.z], [e.x, e.y, e.z], 1, () => {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) M.poe('tinta', caixa(0.11, 0.11, comp), '#e0b23c', [(sx * l) / 2, (sy * l) / 2, 0]);
      for (let i = 0; i < n; i++) {
        const z = -comp / 2 + ((i + 0.5) * comp) / n, c = Math.hypot(l, comp / n), an = Math.atan2(comp / n, l) * (i % 2 ? 1 : -1);
        for (const s of [-1, 1]) { M.poe('tinta', caixa(c, 0.06, 0.06), '#e0b23c', [0, (s * l) / 2, z], [0, an, 0]); M.poe('tinta', caixa(0.06, c, 0.06), '#e0b23c', [(s * l) / 2, 0, z], [an, 0, 0]); }
      }
    });
  };
  /* guindaste */
  const X = OBRA + 4.6;
  M.poe('fosco', caixaR(3, 0.7, 3, 0.08), '#9aa39b', [X, 0.35, -6.5]);
  trelica([X, 0.7, -6.5], [X, 15.5, -6.5], 1.1, 13);
  trelica([X + 5.4, 15.9, -6.5], [X - 12, 15.9, -6.5], 0.9, 16);
  M.poe('tinta', caixaR(1.5, 1.5, 1.5, 0.1), '#1f7a52', [X, 14.6, -5.6]);
  M.poe('aceso', caixa(1.2, 0.8, 0.02), forte('#ffe2b0', 1.8), [X, 14.8, -4.84]);
  M.poe('fosco', caixaR(2, 1.6, 1.3, 0.08), '#7f8a84', [X + 4.7, 15.1, -6.5]);
  M.poe('ferro', tubo([[X, 18.6, -6.5], [X - 11, 16.3, -6.5]], 0.04, 2, 5), ESC);
  M.poe('ferro', tubo([[X, 18.6, -6.5], [X + 5, 16.3, -6.5]], 0.04, 2, 5), ESC);
  M.poe('tinta', caixa(0.5, 2.6, 0.5), '#e0b23c', [X, 17.3, -6.5]);
  M.poe('aceso', esfera(0.2, 10, 8), forte('#ff4a3a', 4), [X, 18.8, -6.5]);

  /* o prédio subindo: lajes, pilares e andaime */
  for (let k = 0; k < 4; k++) {
    M.poe('fosco', caixa(8.6, 0.28, 5.4), '#a3aca3', [OBRA - 2, 0.14 + k * 2.9, -6.6]);
    if (k === 3) break;
    for (const dx of [-3.8, -1.3, 1.3, 3.8]) for (const dz of [-2.3, 2.3]) M.poe('fosco', caixa(0.36, 2.7, 0.36), '#8b958d', [OBRA - 2 + dx, 1.6 + k * 2.9, -6.6 + dz]);
    M.poe('aceso', esfera(0.1, 10, 8), forte('#ffdca0', 5), [OBRA - 3.4 + k * 1.4, 2.7 + k * 2.9, -5]);
    if (k < 2) M.poe('fosco', caixa(5, 1.5 + k * 0.4, 0.2), '#a86848', [OBRA - 3.2 + k * 2, 1 + k * 2.9, -8.6]);
  }
  for (let i = 0; i < 10; i++) M.poe('ferro', cilindro(0.03, 0.03, 1.3, 5), '#9a5a3a', [OBRA - 5.8 + i * 0.84, 9.6, -4.3 - (i % 2) * 4.6]);
  for (const dx of [-6.3, -4.1, -1.9, 0.3, 2.3]) M.poe('ferro', cilindro(0.045, 0.045, 9.4, 8), '#8fa39a', [OBRA + dx, 4.7, -3.4]);
  for (let k = 1; k < 5; k++) M.poe('tinta', caixa(8.8, 0.07, 0.8), '#a9804e', [OBRA - 2, k * 1.9, -3.6]);

  /* tapume, tijolos, areia e cones */
  for (let i = 0; i < 6; i++) M.poe('tinta', caixaR(1.5, 1.9, 0.08, 0.02), i % 2 ? '#1f7a52' : '#1a6846', [OBRA - 5.6 + i * 1.53, 0.98, -2.4]);
  for (let i = 0; i < 26; i++) M.poe('fosco', caixaR(0.5, 0.2, 0.24, 0.02), r.de(['#b5653f', '#a65633', '#c07650']), [OBRA + 4.4 + (i % 5) * 0.53, 0.12 + Math.floor(i / 10) * 0.22, -1.5 + (Math.floor(i / 5) % 2) * 0.27]);
  M.poe('fosco', new THREE.ConeGeometry(1.2, 0.95, 26), '#c9b183', [OBRA + 6.3, 0.45, -3.4]);
  for (const dx of [-6, 3.4]) { M.poe('tinta', new THREE.ConeGeometry(0.2, 0.62, 18), '#ee7a34', [OBRA + dx, 0.34, 0.7]); M.poe('tinta', caixaR(0.5, 0.05, 0.5, 0.02), '#ee7a34', [OBRA + dx, 0.03, 0.7]); M.poe('fosco', cilindro(0.09, 0.125, 0.13, 18), '#f4f4ea', [OBRA + dx, 0.4, 0.7]); }
  M.monta(grupo, MAT);
  const n = letreiro(textos.obra, 0.62, '#eafff0', 1.3);
  n.position.set(OBRA - 1.8, 1.1, -2.34);
  grupo.add(n);

  /* a carga pendurada */
  const carga = new THREE.Group();
  {
    const c = new Montador();
    c.poe('ferro', cilindro(0.025, 0.025, 6.6, 6), ESC, [0, 3.3, 0]);
    c.poe('ferro', caixaR(0.36, 0.42, 0.3, 0.05), '#e0b23c', [0, 0, 0]);
    for (const s of [-1, 1]) c.poe('ferro', tubo([[0, -0.15, 0], [s * 0.85, -1.15, 0]], 0.02, 2, 5), ESC);
    c.poe('tinta', caixaR(1.9, 1.15, 1.15, 0.12, 3), '#2fbf71', [0, -1.72, 0]);
    c.monta(carga, MAT);
    const marca = letreiro('{ }', 0.72, '#052e16', 1, 800);
    marca.position.set(0, -1.74, 0.585);
    carga.add(marca);
    grupo.add(carga);
  }
  return {
    grupo, x: OBRA,
    luzes: [
      { p: [OBRA - 2, 4.4, -1], cor: '#ffdca6', forca: 34, alcance: 12 },
      { p: [OBRA + 4.6, 3.4, -1.5], cor: '#a8ffc8', forca: 16, alcance: 9 },
    ],
    anima({ tempo }) {
      carga.position.set(OBRA - 1.2 + Math.sin(tempo * 0.21) * 3.4, 9 + Math.sin(tempo * 0.33) * 0.6, -6.5);
      carga.rotation.z = Math.cos(tempo * 0.21) * 0.05;
      carga.rotation.y = Math.sin(tempo * 0.4) * 0.3;
    },
  };
}

function banca({ r, MAT, textos }: Kit): Lugar {
  const grupo = new THREE.Group(), M = new Montador(), x = BANCA;
  const CORES = ['#2f8f63', '#d9c79a', '#a2452f', '#28525a', '#e6e0d0', '#c58a36', '#1c3a30', '#7fb7a4'];
  M.em([x, 0, -1.6], [0, 0, 0], 1, () => {
    M.poe('tinta', caixaR(6.4, 0.16, 3, 0.04), '#5d7265', [0, 0.08, 0]);
    M.poe('tinta', caixa(6.2, 2.9, 0.12), '#1f5a43', [0, 1.6, -1.4]);
    for (const s of [-1, 1]) M.poe('tinta', caixa(0.12, 2.9, 2.8), '#1f5a43', [s * 3.1, 1.6, 0]);
    M.poe('tinta', caixaR(6.9, 0.22, 3.3, 0.08), '#184a37', [0, 3.16, 0]);
    M.poe('tinta', caixaR(6.5, 0.62, 0.24, 0.05), '#184a37', [0, 3.55, 1.35]);
    // Toldo listrado.
    for (let i = 0; i < 13; i++) M.poe('fosco', caixa(0.5, 0.04, 1.35), i % 2 ? '#eef2e6' : '#2f9a68', [-3 + i * 0.5, 2.86, 2.05], [0.38, 0, 0]);
    const bico = new THREE.ExtrudeGeometry(new THREE.Shape().absarc(0, 0, 0.25, Math.PI, Math.PI * 2, false), { depth: 0.02, bevelEnabled: false, curveSegments: 14 });
    for (let i = 0; i < 13; i++) M.poe('fosco', bico, i % 2 ? '#eef2e6' : '#2f9a68', [-3 + i * 0.5, 2.62, 2.67]);
    // Estantes do fundo, com capas viradas para a rua.
    for (let k = 0; k < 4; k++) {
      M.poe('tinta', caixa(6, 0.05, 0.36), '#8a6242', [0, 0.62 + k * 0.62, -1.15]);
      let dx = -2.9;
      while (dx < 2.8) {
        const capa = r() < 0.3, l = capa ? 0.36 : r.entre(0.06, 0.11), h = capa ? 0.48 : r.entre(0.36, 0.5), c = r.de(CORES);
        M.poe('fosco', caixa(l - 0.01, h, capa ? 0.05 : 0.26), c, [dx + l / 2, 0.645 + k * 0.62 + h / 2, -1.08], [capa ? -0.1 : 0, 0, 0]);
        if (capa) M.poe('fosco', caixa(l * 0.6, 0.05, 0.01), '#f3efe0', [dx + l / 2, 0.645 + k * 0.62 + h * 0.68, -1.04], [-0.1, 0, 0]);
        dx += l + (capa ? 0.04 : 0);
      }
      M.poe('aceso', caixa(5.8, 0.025, 0.03), forte('#ffdca6', 2.8), [0, 1.17 + k * 0.62, -0.98]);
    }
    // Balcão inclinado, com pilhas.
    M.poe('tinta', caixaR(5.9, 0.85, 0.8, 0.04), '#8a6242', [0, 0.58, 0.95]);
    M.em([0, 1.04, 0.98], [0.22, 0, 0], 1, () => {
      M.poe('tinta', caixaR(6, 0.07, 1.05, 0.02), '#a67a50');
      for (let i = 0; i < 11; i++) {
        const n = 1 + Math.floor(r() * 4);
        // Espaço do livro aberto.
        if (i > 5 && i < 9) continue;
        for (let j = 0; j < n; j++) M.poe('fosco', caixaR(0.4, 0.06, 0.54, 0.012), r.de(CORES), [-2.6 + i * 0.52, 0.07 + j * 0.062, 0], [0, r.entre(-0.12, 0.12), 0]);
      }
    });
    // Banco, abajur e um livro aberto para quem quiser sentar.
    M.em([4.7, 0, 0.9], [0, -0.45, 0], 1, () => {
      M.poe('tinta', caixaR(2, 0.09, 0.62, 0.03), '#8a6242', [0, 0.5, 0]);
      M.poe('tinta', caixaR(2, 0.46, 0.08, 0.03), '#8a6242', [0, 0.92, -0.3], [-0.16, 0, 0]);
      for (const s of [-0.8, 0.8]) M.poe('ferro', caixa(0.09, 0.5, 0.52), ESC, [s, 0.25, 0]);
      for (const s of [-1, 1]) M.poe('fosco', caixaR(0.26, 0.03, 0.36, 0.01), '#f6f1e0', [-0.3 + s * 0.125, 0.575, 0.05], [0, 0, s * 0.16]);
    });
    M.poe('ferro', cilindro(0.045, 0.06, 2.7, 10), ESC, [3.75, 1.35, 1.2]);
    M.poe('tinta', cilindro(0.17, 0.36, 0.4, 24, true), '#eadcb4', [3.75, 2.68, 1.2]);
    M.poe('aceso', esfera(0.12, 12, 8), forte('#ffe2ad', 6), [3.75, 2.62, 1.2]);
  });
  // Livro aberto no balcão: é por ele que a câmera sai da banca, no celular em pé.
  const LIVRO = [x + 1.05, 1.32, -0.5] as const, INCLINA = -0.72;
  M.em([...LIVRO], [INCLINA, 0, 0], 1, () => {
    M.poe('tinta', caixaR(1.24, 0.86, 0.03, 0.02), '#8c2f2a', [0, 0, -0.05]);
    for (const s of [-1, 1]) {
      M.poe('fosco', caixaR(0.58, 0.8, 0.05, 0.015), '#f3ecd8', [s * 0.295, 0, -0.015], [0, -s * 0.09, 0]);
      for (let i = 0; i < 11; i++) M.poe('fosco', caixa(0.42 - (i % 4 === 3 ? 0.16 : (i % 3) * 0.02), 0.012, 0.004), '#a79e88', [s * 0.295 - (i % 4 === 3 ? 0.08 : 0), 0.28 - i * 0.055, 0.014], [0, -s * 0.09, 0]);
    }
  });
  M.monta(grupo, MAT);
  const n = letreiro(textos.banca, 0.46, '#eafff0', 1.8);
  n.position.set(x, 3.56, -0.12);
  grupo.add(n);

  /* um camundongo branco no balcão, para quem leu Flores para Algernon */
  const rato = new THREE.Group();
  const g = malhaSDF((a, b, c) => {
    let d = elipsoide(a, b, c, [0, 0.1, 0], [0.17, 0.1, 0.1]);
    d = une(d, elipsoide(a, b, c, [0.17, 0.11, 0], [0.09, 0.065, 0.06]), 0.05);
    for (const s of [-1, 1]) d = une(d, elipsoide(a, b, c, [0.13, 0.18, s * 0.055], [0.018, 0.045, 0.04]), 0.015);
    return d;
  }, [-0.22, -0.02, -0.14], [0.3, 0.26, 0.14], 40);
  const pelo = new THREE.MeshStandardMaterial({ color: '#cfcabf', roughness: 0.85 }), rosa = new THREE.MeshStandardMaterial({ color: '#e9a9a0', roughness: 0.6 });
  const rabo = new THREE.Mesh(tubo([[-0.15, 0.06, 0], [-0.28, 0.03, 0.04], [-0.38, 0.03, -0.02], [-0.46, 0.05, 0.03]], 0.012, 16, 6), rosa);
  const nariz = new THREE.Mesh(esfera(0.013, 8, 6), rosa);
  nariz.position.set(0.262, 0.112, 0);
  rato.add(new THREE.Mesh(g, pelo), rabo, nariz);
  for (const s of [-1, 1]) { const o = new THREE.Mesh(esfera(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: '#1a0f0f' })); o.position.set(0.205, 0.138, s * 0.042); rato.add(o); }
  rato.traverse((o) => (o.castShadow = true));
  rato.scale.setScalar(1.25);
  grupo.add(rato);
  return {
    grupo, x: BANCA,
    portas: { livro: { no: ancora(grupo, [LIVRO[0], LIVRO[1] + 0.02, LIVRO[2] + 0.045], [INCLINA, 0, 0]), l: 1.14, a: 0.78, tipo: 'papel' } },
    luzes: [
      { p: [x - 0.6, 2.65, 0.5], cor: '#ffd9a0', forca: 14, alcance: 8 },
      { p: [x + 3.8, 2.4, 0.2], cor: '#ffe0ae', forca: 10, alcance: 6 },
    ],
    anima({ tempo }) {
      // Anda um pouco, para, fareja, volta.
      const v = (tempo * 0.09) % 1, ida = v < 0.5, k = ida ? v * 2 : 2 - v * 2;
      const e = Math.min(1, Math.max(0, (k - 0.2) / 0.6));
      rato.position.set(x - 2.3 + e * 3.6, 1.19 + Math.abs(Math.sin(tempo * 16)) * 0.012 * (e > 0 && e < 1 ? 1 : 0), 0.1);
      rato.rotation.set(0, ida ? -0.35 : Math.PI + 0.35, e <= 0 || e >= 1 ? 0.06 + Math.sin(tempo * 11) * 0.03 : 0);
    },
  };
}

function orelhao({ MAT }: Kit): Lugar {
  const grupo = new THREE.Group(), M = new Montador(), x = ORELHAO;
  M.em([x, 0, -1.2], [0, 0, 0], 1, () => {
    M.poe('fosco', cilindro(1.5, 1.6, 0.14, 40), '#8f9c92', [0, 0.05, 0.2]);
    M.poe('ferro', cilindro(0.075, 0.085, 2.6, 16), '#5f7268', [0, 1.3, -0.42]);
    M.poe('ferro', caixaR(0.5, 0.72, 0.24, 0.05), '#2c3b34', [0, 1.62, -0.22]);
    M.poe('ferro', caixaR(0.42, 0.18, 0.03, 0.02), '#0c1a14', [0, 1.83, -0.09]);
    M.poe('aceso', caixaR(0.36, 0.12, 0.02, 0.01), forte(VERDE, 1.2), [0.0, 1.83, -0.075]);
    for (let i = 0; i < 12; i++) M.poe('tinta', caixaR(0.07, 0.055, 0.03, 0.01), '#d8e6dc', [0.02 + (i % 3) * 0.09, 1.68 - Math.floor(i / 3) * 0.075, -0.09]);
    // Guarda-corpo do mirante.
    for (let i = 0; i < 15; i++) M.poe('ferro', caixa(0.05, 1.05, 0.05), ESC, [-9 + i * 1.35, 0.55, -4.6]);
    for (const y of [0.62, 1.08]) M.poe('ferro', caixaR(19.2, 0.07, 0.09, 0.02), ESC, [0.4, y, -4.6]);
    M.em([-5.2, 0, -2.6], [0, 0.3, 0], 1, () => { M.poe('ferro', cilindro(0.06, 0.09, 1.3, 12), '#5f7268', [0, 0.65, 0]); M.poe('ferro', cilindro(0.13, 0.17, 0.75, 20), '#7fb7a4', [0, 1.45, 0], [Math.PI / 2 - 0.15, 0, 0]); });
  });
  M.monta(grupo, MAT);
  /* a concha: metade de um ovo, aberta para a frente */
  const casca = new THREE.MeshStandardMaterial({ color: '#168a4b', roughness: 0.3, metalness: 0.05, side: THREE.DoubleSide });
  const g = new THREE.SphereGeometry(1, 48, 32, Math.PI * 0.06, Math.PI * 0.88, 0, Math.PI * 0.82);
  g.rotateY(0);
  const concha = new THREE.Mesh(g, casca);
  concha.scale.set(0.82, 0.95, 0.86);
  concha.rotation.set(0, Math.PI, 0);
  concha.position.set(x, 2.02, -1.2);
  concha.castShadow = true;
  const fone = new THREE.Group();
  {
    const f = new Montador();
    f.poe('tinta', caixaR(0.075, 0.42, 0.075, 0.03), '#11241b', [0, 0, 0]);
    for (const s of [-1, 1]) f.poe('tinta', cilindro(0.068, 0.06, 0.08, 18), '#11241b', [0, s * 0.18, 0.04], [Math.PI / 2, 0, 0]);
    f.monta(fone, MAT);
    fone.position.set(x - 0.17, 1.6, -1.2 - 0.05);
  }
  grupo.add(concha, fone);
  const ondas = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(rosca(1, 0.012, 6, 60), new THREE.MeshBasicMaterial({ color: forte(VERDE, 2), transparent: true, depthWrite: false }));
    m.position.set(x, 1.95, -0.9);
    grupo.add(m);
    return m;
  });
  return {
    grupo, x: ORELHAO,
    luzes: [
      { p: [x + 0.25, 2.75, -0.75], cor: '#e4ffd9', forca: 2.6, alcance: 5 },
      { p: [x + 2.4, 3.4, 1.6], cor: '#ffe0b0', forca: 14, alcance: 9 },
    ],
    anima({ tempo }) {
      // Toca duas vezes e descansa, como telefone de verdade.
      const v = tempo % 3.6, toca = v < 0.9 || (v > 1.15 && v < 2.05);
      fone.rotation.z = toca ? Math.sin(tempo * 62) * 0.045 : 0;
      ondas.forEach((m, i) => {
        const k = (v / 2.4 - i * 0.16);
        m.visible = k > 0 && k < 1;
        m.scale.setScalar(0.95 + k * 1.5);
        (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k) * 0.75;
      });
    },
  };
}

export async function criaFim(k: Kit): Promise<Lugar[]> {
  const lista: Lugar[] = [];
  for (const faz of [obra, banca, orelhao]) {
    await respira();
    lista.push(faz(k));
  }
  return lista;
}
