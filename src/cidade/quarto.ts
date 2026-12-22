// Sobre: o quarto onde tudo começa. O computador é a ponta do fio verde.
import * as THREE from 'three';
import { Montador, caixa, caixaR, cilindro, esfera, rosca, torno, tubo } from '../viagem/modelagem';
import { ancora, FONTE, VERDE, forte, letreiro, placa, type Kit, type Lugar } from './base';

export const QUARTO = { x: -44, y: 9 };

export function criaQuarto({ r, MAT }: Kit): Lugar {
  const grupo = new THREE.Group();
  const M = new Montador();
  const MAD = '#8a6242', ESC = '#26332d', PAREDE = '#3f6354';

  /* o prédio, aberto só no quarto */
  M.em([QUARTO.x, 0, 0], [0, 0, 0], 1, () => {
    M.poe('predio', caixa(10.5, 9, 8), '#8fa192', [0, 4.5, -4.2]);
    M.poe('predio', caixa(10.5, 7.6, 8), '#8fa192', [0, 16.6, -4.2]);
    for (const s of [-1, 1]) M.poe('tinta', caixa(1.45, 3.8, 8), '#8fa192', [s * 4.53, 10.9, -4.2]);
    M.poe('tinta', caixaR(11, 0.3, 8.6, 0.05), '#5d7265', [0, 20.5, -4.2]);
    M.poe('tinta', caixaR(8.2, 0.2, 0.9, 0.04), '#5d7265', [0, 8.95, 0.1]);
    M.poe('tinta', caixaR(8.2, 0.24, 0.7, 0.04), '#5d7265', [0, 12.75, 0]);
    // Varanda baixa: ferro fino, para não tapar o quarto.
    M.poe('ferro', caixa(7.6, 0.05, 0.05), ESC, [0, 9.75, 0.48]);
    for (let i = 0; i <= 19; i++) M.poe('ferro', caixa(0.025, 0.7, 0.025), ESC, [-3.8 + i * 0.4, 9.4, 0.48]);
    M.poe('tinta', caixaR(1.6, 2.6, 0.2, 0.05), '#24453a', [0, 1.3, -0.12]);
    // Estrutura do letreiro na cobertura.
    for (const x of [-3.4, -1.1, 1.1, 3.4]) M.poe('ferro', caixa(0.1, 2.4, 0.1), ESC, [x, 21.7, -1.6], [0.12, 0, 0]);
    for (const y of [21.2, 22.6]) M.poe('ferro', caixa(8, 0.08, 0.08), ESC, [0, y, -1.6]);
  });
  const nome = letreiro('Belo Horizonte', 1.65, '#e9fff1', 1.7);
  nome.position.set(QUARTO.x + 0.45, 21.9, -1.45);
  grupo.add(nome);
  M.poe('aceso', esfera(0.32, 18, 12), forte(VERDE, 3.4), [QUARTO.x - (nome.userData.largura as number) / 2 - 0.15, 21.9, -1.45]);

  M.em([QUARTO.x, QUARTO.y, 0], [0, 0, 0], 1, () => {
    /* caixa do quarto */
    M.poe('tinta', caixa(7.6, 0.08, 6.4), '#7c5a40', [0, 0.02, -3.1]);
    for (let i = 0; i < 12; i++) M.poe('tinta', caixa(0.02, 0.01, 6.3), '#5b402c', [-3.6 + i * 0.65, 0.065, -3.1]);
    M.poe('fosco', caixa(7.6, 3.7, 0.1), PAREDE, [0, 1.85, -6.2]);
    for (const s of [-1, 1]) M.poe('fosco', caixa(0.1, 3.7, 6.4), '#365648', [s * 3.8, 1.85, -3.1]);
    M.poe('fosco', caixa(7.6, 0.1, 6.4), '#2c463b', [0, 3.72, -3.1]);
    M.poe('fosco', caixaR(3.6, 0.03, 2.4, 0.01), '#2a7d58', [0.1, 0.08, -2.6]);
    M.poe('fosco', caixaR(3.3, 0.034, 2.1, 0.01), '#e3dcc6', [0.1, 0.082, -2.6]);
    M.poe('fosco', caixaR(3.0, 0.038, 1.8, 0.01), '#2a7d58', [0.1, 0.084, -2.6]);

    /* mesa, monitores, teclado, luminária e café */
    M.poe('tinta', caixaR(3.5, 0.09, 1.25, 0.03), MAD, [-0.3, 1.02, -5.2]);
    for (const x of [-1.9, 1.3]) for (const z of [-5.7, -4.7]) M.poe('ferro', caixa(0.07, 1, 0.07), ESC, [x, 0.5, z]);
    M.poe('tinta', caixaR(0.7, 0.75, 1, 0.03), '#6d4c33', [1.0, 0.6, -5.25]);
    for (const y of [0.42, 0.68]) M.poe('latao', caixa(0.22, 0.03, 0.03), '#d0a650', [1.0, y, -4.73]);
    for (const [x, g, l] of [[-0.75, 0.12, 1.55], [0.85, -0.3, 1.2]] as const) {
      M.em([x, 1.07, -5.35], [0, g, 0], 1, () => {
        M.poe('ferro', caixaR(0.5, 0.03, 0.3, 0.01), ESC, [0, 0.02, 0]);
        M.poe('ferro', caixa(0.07, 0.5, 0.05), ESC, [0, 0.25, -0.05]);
        M.poe('ferro', caixaR(l, 0.92, 0.06, 0.02), '#161d1a', [0, 0.78, 0]);
      });
    }
    M.poe('ferro', caixaR(0.95, 0.04, 0.32, 0.015), '#1f2925', [-0.75, 1.09, -4.86]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 13; j++) M.poe('tinta', caixaR(0.055, 0.03, 0.055, 0.01), j === 5 && i === 1 ? VERDE : '#44534b', [-1.17 + j * 0.07, 1.12, -4.97 + i * 0.07]);
    M.poe('tinta', caixaR(0.1, 0.04, 0.16, 0.02), '#44534b', [-0.08, 1.09, -4.85]);
    M.poe('tinta', torno([[0, 0], [0.075, 0], [0.085, 0.17], [0.07, 0.17], [0.065, 0.02], [0, 0.02]], 20), '#e8e2d2', [0.2, 1.07, -4.8]);
    M.poe('tinta', rosca(0.05, 0.014, 6, 16), '#e8e2d2', [0.3, 1.16, -4.8]);
    M.poe('fosco', cilindro(0.068, 0.068, 0.005, 16), '#2a1408', [0.2, 1.21, -4.8]);
    M.poe('latao', tubo([[-1.85, 1.07, -5.5], [-1.85, 1.75, -5.55], [-1.6, 2.1, -5.3], [-1.3, 2.0, -5.1]], 0.025, 20, 8), '#d0a650');
    M.poe('tinta', torno([[0.05, 0.22], [0.2, 0.02], [0.22, 0]], 22), '#1f7a52', [-1.27, 1.84, -5.07], [0.3, 0, -0.35]);
    M.poe('aceso', esfera(0.07, 12, 8), forte('#ffe0ab', 6), [-1.28, 1.86, -5.06]);

    /* cadeira */
    M.em([-0.6, 0, -3.95], [0, 0.5, 0], 1, () => {
      for (let i = 0; i < 5; i++) M.poe('ferro', caixa(0.42, 0.05, 0.06), ESC, [Math.cos(i * 1.257) * 0.21, 0.13, Math.sin(i * 1.257) * 0.21], [0, -i * 1.257, 0]);
      M.poe('ferro', cilindro(0.04, 0.04, 0.45, 10), '#9aa69f', [0, 0.35, 0]);
      M.poe('tinta', caixaR(0.68, 0.12, 0.66, 0.06), '#1f4a3a', [0, 0.62, 0]);
      M.poe('tinta', caixaR(0.64, 0.95, 0.1, 0.05), '#1f4a3a', [0, 1.2, 0.34], [0.12, 0, 0]);
      for (const s of [-1, 1]) M.poe('ferro', caixaR(0.07, 0.05, 0.42, 0.02), ESC, [s * 0.38, 0.88, 0.05]);
    });

    /* estante com livros, vinil e violão: literatura e música */
    M.em([2.95, 0, -5.55], [0, 0, 0], 1, () => {
      for (const s of [-0.72, 0.72]) M.poe('tinta', caixa(0.06, 3, 0.55), MAD, [s, 1.5, 0]);
      for (let k = 0; k < 6; k++) {
        const y = 0.1 + k * 0.56;
        M.poe('tinta', caixa(1.46, 0.05, 0.55), MAD, [0, y, 0]);
        if (k === 5) continue;
        let x = -0.66;
        while (x < (k === 2 ? 0.05 : 0.55)) {
          const l = r.entre(0.05, 0.1), h = r.entre(0.32, 0.47);
          M.poe('fosco', caixa(l - 0.008, h, 0.34), r.de(['#2f8f63', '#d9c79a', '#a2452f', '#28525a', '#e6e0d0', '#c58a36', '#1c3a30']), [x + l / 2, y + h / 2 + 0.025, 0.02], [0, 0, r() < 0.08 ? 0.12 : 0]);
          x += l;
        }
      }
      M.poe('ferro', cilindro(0.2, 0.2, 0.012, 28), '#121614', [0.38, 1.46, 0.1], [Math.PI / 2 - 0.2, 0, 0]);
      M.poe('tinta', cilindro(0.07, 0.07, 0.014, 18), VERDE, [0.38, 1.46, 0.106], [Math.PI / 2 - 0.2, 0, 0]);
    });
    M.em([1.75, 0.06, -5.75], [-0.16, -0.25, 0.06], 1, () => {
      const c = new THREE.Shape();
      c.moveTo(0, 0); c.bezierCurveTo(0.42, 0, 0.42, 0.5, 0.2, 0.56); c.bezierCurveTo(0.36, 0.66, 0.3, 0.98, 0, 0.98); c.bezierCurveTo(-0.3, 0.98, -0.36, 0.66, -0.2, 0.56); c.bezierCurveTo(-0.42, 0.5, -0.42, 0, 0, 0);
      M.poe('tinta', new THREE.ExtrudeGeometry(c, { depth: 0.1, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), '#b9742f', [0, 0, 0]);
      M.poe('fosco', cilindro(0.09, 0.09, 0.02, 20), '#20130a', [0, 0.62, 0.115], [Math.PI / 2, 0, 0]);
      M.poe('tinta', caixa(0.06, 0.95, 0.04), '#4d3019', [0, 1.35, 0.1]);
      M.poe('tinta', caixaR(0.11, 0.22, 0.04, 0.01), '#4d3019', [0, 1.9, 0.09]);
    });

    /* cama com a mala aberta: a próxima viagem */
    M.em([-2.75, 0, -2.2], [0, 0, 0], 1, () => {
      M.poe('tinta', caixaR(1.75, 0.3, 3.2, 0.04), MAD, [0, 0.25, 0]);
      M.poe('fosco', caixaR(1.65, 0.3, 3.1, 0.1, 3), '#e6e3d6', [0, 0.52, 0]);
      M.poe('fosco', caixaR(1.72, 0.2, 1.9, 0.09, 3), '#2a7d58', [0, 0.62, 0.6]);
      M.poe('fosco', caixaR(1.2, 0.22, 0.5, 0.1, 3), '#f2efe4', [0, 0.76, -1.2]);
      M.em([0.1, 0.72, 0.55], [0, 0.35, 0], 1, () => {
        M.poe('tinta', caixaR(1.05, 0.26, 0.7, 0.05), '#c58a36', [0, 0.14, 0]);
        M.poe('fosco', caixa(0.92, 0.02, 0.58), '#3b2a1c', [0, 0.275, 0]);
        M.poe('tinta', caixaR(1.05, 0.7, 0.16, 0.05), '#c58a36', [0, 0.6, -0.4], [-0.22, 0, 0]);
        M.poe('fosco', caixaR(0.4, 0.09, 0.3, 0.03), '#d9e6dd', [-0.22, 0.32, 0.05]);
        M.poe('fosco', caixaR(0.34, 0.1, 0.36, 0.03), '#a2452f', [0.24, 0.32, 0]);
      });
    });
    M.poe('tinta', cilindro(0.2, 0.15, 0.36, 18), '#c9b48f', [3.2, 0.22, -3.6]);
    for (let i = 0; i < 9; i++) M.poe('fosco', esfera(1, 8, 6), i % 2 ? '#3f9a66' : '#2f7d52', [3.2 + Math.cos(i * 2.4) * 0.24, 0.75 + (i % 3) * 0.22, -3.6 + Math.sin(i * 2.4) * 0.24], [0.5, i, 0.5], [0.09, 0.34, 0.16]);
  });
  M.monta(grupo, MAT);

  /* telas do computador: código correndo */
  const linhas = Array.from({ length: 40 }, () => Array.from({ length: 1 + Math.floor(r() * 5) }, () => 3 + Math.floor(r() * 9)));
  const recuo = linhas.map(() => Math.floor(r() * 4));
  let desce = 0;
  const codigo = placa(1.47, 0.84, 400, (c, l, a) => {
    c.fillStyle = '#07130e';
    c.fillRect(0, 0, l, a);
    for (let i = 0; i < 16; i++) {
      const n = (i + desce) % linhas.length;
      let x = 40 + recuo[n] * 26;
      c.fillStyle = '#2c4a3c';
      c.fillRect(12, 14 + i * 21, 14, 9);
      linhas[n].forEach((w, j) => {
        c.fillStyle = ['#4ade80', '#a7f3c8', '#e9d8a0', '#7fb7c9'][(n + j) % 4];
        c.fillRect(x, 14 + i * 21, w * 11, 9);
        x += w * 11 + 12;
      });
    }
    c.fillStyle = '#4ade80';
    c.fillRect(40, 14 + 15 * 21, 12, 14);
  }, 1.5);
  codigo.position.set(QUARTO.x - 0.75, QUARTO.y + 1.85, -5.31);
  codigo.rotation.y = 0.12;
  const segundo = placa(1.12, 0.84, 400, (c, l, a) => {
    c.fillStyle = '#0a1713';
    c.fillRect(0, 0, l, a);
    c.fillStyle = '#e4ede7';
    c.font = `700 44px ${FONTE}`;
    c.fillText('BH', 26, 62);
    c.strokeStyle = '#4ade80';
    c.lineWidth = 6;
    c.beginPath();
    for (let i = 0; i <= 20; i++) c.lineTo(26 + (i / 20) * (l - 52), a - 60 - i * 7 - Math.sin(i * 1.3) * 22);
    c.stroke();
    c.fillStyle = '#244638';
    for (let i = 0; i < 9; i++) c.fillRect(26 + i * 45, a - 40, 30, 14);
  }, 1.3);
  segundo.position.set(QUARTO.x + 0.84, QUARTO.y + 1.85, -5.31);
  segundo.rotation.y = -0.3;
  grupo.add(codigo, segundo);

  let relogio = 0;
  return {
    grupo,
    x: QUARTO.x,
    portas: { monitor: { no: ancora(codigo, [0, 0, 0.012]), l: 1.47, a: 0.84, tipo: 'tela' } },
    luzes: [
      { p: [QUARTO.x - 1.1, QUARTO.y + 2.1, -4.6], cor: '#ffcf94', forca: 13, alcance: 7 },
      { p: [QUARTO.x - 0.3, QUARTO.y + 1.9, -4.5], cor: '#6ef0a6', forca: 7, alcance: 6 },
      { p: [QUARTO.x + 0.6, QUARTO.y + 3.1, -1.8], cor: '#ffdcb0', forca: 11, alcance: 8 },
    ],
    anima({ dt }) {
      relogio += dt;
      if (relogio < 0.45) return;
      relogio = 0;
      desce++;
      codigo.refaz();
    },
  };
}
