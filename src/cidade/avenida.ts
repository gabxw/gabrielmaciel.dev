// Trajetória: as três empresas, na mesma ordem do texto (a atual primeiro).
import * as THREE from 'three';
import { Montador, caixa, caixaR, cilindro, esfera, torno } from '../viagem/modelagem';
import { VERDE, forte, letreiro, placa, sala, type Kit, type Lugar } from './base';

export const EMPRESAS = [-24, -9, 3];

export function criaAvenida({ r, MAT, textos }: Kit): Lugar[] {
  const ESC = '#26332d';
  const barras = (semente: number) => (c: CanvasRenderingContext2D, l: number, a: number) => {
    c.fillStyle = '#081410';
    c.fillRect(0, 0, l, a);
    for (let i = 0; i < 9; i++) {
      const h = (0.25 + 0.6 * Math.abs(Math.sin(i * 1.7 + semente))) * a * 0.7;
      c.fillStyle = i % 3 === 1 ? '#4ade80' : '#2f7d57';
      c.fillRect(l * 0.07 + (i * l * 0.86) / 9, a * 0.88 - h, (l * 0.86) / 12, h);
    }
    c.fillStyle = '#cfe9da';
    c.fillRect(l * 0.07, a * 0.08, l * 0.32, a * 0.05);
  };

  /* atual: a torre, com o saguão cheio de painéis */
  const torre = new THREE.Group();
  {
    const M = new Montador(), x = EMPRESAS[0];
    M.em([x, 0, 0], [0, 0, 0], 1, () => {
      sala(M, { l: 11, a: 4.6, p: 7, parede: '#4c6b5e', piso: '#9aa79e', fachada: '#5f7a6d', cima: 26.6 });
      M.poe('tinta', caixaR(3.6, 1.15, 0.8, 0.06), '#24453a', [-2.4, 0.6, -3.6]);
      M.poe('tinta', caixaR(3.8, 0.09, 1, 0.03), '#b98a55', [-2.4, 1.2, -3.6]);
      M.poe('aceso', caixa(3.5, 0.04, 0.02), forte(VERDE, 2.4), [-2.4, 0.12, -3.18]);
      for (const dx of [-4.6, 4.6]) {
        M.poe('tinta', cilindro(0.32, 0.26, 0.6, 18), '#d8d2c0', [dx, 0.32, -0.9]);
        for (let i = 0; i < 8; i++) M.poe('fosco', esfera(1, 8, 6), i % 2 ? '#3f9a66' : '#2f7d52', [dx + Math.cos(i * 2.4) * 0.3, 1.05 + (i % 3) * 0.25, -0.9 + Math.sin(i * 2.4) * 0.3], [0.5, i, 0.5], [0.1, 0.42, 0.18]);
      }
      for (const dx of [1.4, 3.6]) { M.poe('tinta', caixaR(1.5, 0.4, 0.8, 0.12, 3), '#2f6b52', [dx, 0.35, -2.2]); M.poe('tinta', caixaR(1.5, 0.7, 0.2, 0.08, 3), '#2f6b52', [dx, 0.7, -2.6]); }
      for (let i = 0; i < 5; i++) M.poe('aceso', caixa(1.3, 0.03, 0.12), forte('#ffeccc', 3), [-4.2 + i * 2.1, 4.56, -2.6]);
      M.poe('vidro', caixa(4.6, 4.3, 0.05), '#bfe6d6', [-3.1, 2.2, -0.15]);
      M.poe('vidro', caixa(4.6, 4.3, 0.05), '#bfe6d6', [3.1, 2.2, -0.15]);
      for (const dx of [-5.3, -0.8, 0.8, 5.3]) M.poe('ferro', caixa(0.07, 4.5, 0.09), ESC, [dx, 2.25, -0.15]);
    });
    M.monta(torre, MAT);
    [[-3.6, 2], [-0.4, 5], [2.9, 9]].forEach(([dx, s]) => {
      const p = placa(2.7, 1.5, 180, barras(s), 1.3);
      p.position.set(x + dx, 2.75, -6.85);
      torre.add(p);
    });
    const n = letreiro(textos.empresas[0], 0.82, '#e9fff1', 1.7);
    n.position.set(x, 5.24, 0.33);
    torre.add(n);
  }

  /* informática: vitrine de computadores */
  const loja = new THREE.Group();
  {
    const M = new Montador(), x = EMPRESAS[1];
    M.em([x, 0, 0], [0, 0, 0], 1, () => {
      sala(M, { l: 9, a: 3.8, p: 6, parede: '#35525a', piso: '#7f8d88', fachada: '#3c5f68', cima: 5.7 });
      for (const [z, y] of [[-1.5, 0.75], [-4.6, 1.3]] as const) {
        M.poe('tinta', caixaR(7.6, 0.08, 1.1, 0.02), '#c9b48f', [0, y, z]);
        for (const dx of [-3.6, 0, 3.6]) M.poe('ferro', caixa(0.08, y, 0.9), ESC, [dx, y / 2, z]);
        for (let i = 0; i < 5; i++) {
          const dx = -3 + i * 1.5;
          M.poe('fosco', caixaR(0.95, 0.78, 0.7, 0.06), '#d8d2be', [dx, y + 0.48, z - 0.1]);
          M.poe('fosco', caixaR(1, 0.1, 0.75, 0.02), '#c6bfa8', [dx, y + 0.07, z - 0.1]);
          M.poe('aceso', caixaR(0.74, 0.55, 0.02, 0.01), forte(i % 3 === 1 ? '#ffd48a' : i % 2 ? '#7fd3e6' : VERDE, 0.9 + r() * 0.5), [dx, y + 0.5, z + 0.255]);
          for (let j = 0; j < 4; j++) M.poe('aceso', caixa(0.3 + r() * 0.25, 0.03, 0.01), '#06120d', [dx - 0.08, y + 0.66 - j * 0.1, z + 0.268]);
        }
      }
      for (const dx of [-2.6, 0, 2.6]) M.poe('aceso', caixa(1.6, 0.04, 0.14), forte('#e6f6ff', 3), [dx, 3.76, -2.6]);
    });
    M.monta(loja, MAT);
    const n = letreiro(textos.empresas[1], 0.8, '#bdeaf6', 1.7);
    n.position.set(x, 4.44, 0.33);
    loja.add(n);
  }

  /* material elétrico: lâmpadas por todo lado */
  const eletrica = new THREE.Group();
  const lampadas: { m: THREE.Mesh; f: number }[] = [];
  {
    const M = new Montador(), x = EMPRESAS[2];
    M.em([x, 0, 0], [0, 0, 0], 1, () => {
      sala(M, { l: 9, a: 3.8, p: 6, parede: '#6b5638', piso: '#8d8577', fachada: '#7d6238', cima: 1.9 });
      M.poe('tinta', caixaR(6.4, 1.05, 0.9, 0.05), '#4d3a22', [0, 0.55, -2.3]);
      M.poe('tinta', caixaR(6.7, 0.09, 1.1, 0.03), '#c79a5a', [0, 1.12, -2.3]);
      for (let k = 0; k < 4; k++) {
        M.poe('tinta', caixa(8.2, 0.06, 0.6), '#8a6a40', [0, 0.7 + k * 0.78, -5.6]);
        for (let i = 0; i < 17; i++) M.poe('fosco', caixaR(0.36, 0.3 + r() * 0.28, 0.36, 0.03), r.de(['#d8b060', '#2f7d57', '#c4553a', '#e6e0cc', '#3c6570']), [-3.9 + i * 0.49, 0.9 + k * 0.78, -5.6]);
      }
      for (let i = 0; i < 4; i++) { M.poe('ferro', torno([[0.12, 0], [0.34, 0], [0.34, 0.24], [0.12, 0.24]], 24), ['#c4553a', '#2f7d57', '#d8b060', '#26332d'][i], [-2.4 + i * 0.8, 1.3, -2.3], [0, 0, 0]); }
    });
    M.monta(eletrica, MAT);
    const g = torno([[0, -0.2], [0.1, -0.17], [0.17, -0.06], [0.16, 0.05], [0.07, 0.16], [0.06, 0.22], [0, 0.22]], 18);
    for (let i = 0; i < 15; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff' }));
      const y = 2.35 + ((i * 7) % 5) * 0.22;
      m.position.set(x - 3.6 + i * 0.515, y, -0.9 - ((i * 3) % 4) * 0.55);
      const f = new THREE.Mesh(cilindro(0.012, 0.012, 3.8 - y, 5), new THREE.MeshBasicMaterial({ color: '#0f1613' }));
      f.position.set(m.position.x, (3.8 + y) / 2 + 0.1, m.position.z);
      eletrica.add(m, f);
      lampadas.push({ m, f: i });
    }
    const n = letreiro(textos.empresas[2], 0.78, '#ffe2a8', 1.8);
    n.position.set(x, 4.44, 0.33);
    eletrica.add(n);
  }

  const calor = new THREE.Color('#ffc774');
  return [
    { grupo: torre, x: EMPRESAS[0], luzes: [{ p: [EMPRESAS[0] - 2, 3.6, -3], cor: '#e9f7e6', forca: 26, alcance: 10 }, { p: [EMPRESAS[0] + 3, 3.4, -3.4], cor: '#8df0b8', forca: 17, alcance: 9 }] },
    { grupo: loja, x: EMPRESAS[1], luzes: [{ p: [EMPRESAS[1], 3.2, -1.6], cor: '#cdeefa', forca: 24, alcance: 9 }] },
    {
      grupo: eletrica, x: EMPRESAS[2], luzes: [{ p: [EMPRESAS[2], 2.9, -1.5], cor: '#ffc87a', forca: 30, alcance: 9 }],
      anima({ tempo }) {
        lampadas.forEach(({ m, f }) => (m.material as THREE.MeshBasicMaterial).color.copy(calor).multiplyScalar(2.6 + 1.6 * Math.sin(tempo * 1.4 + f * 0.7)));
      },
    },
  ];
}
