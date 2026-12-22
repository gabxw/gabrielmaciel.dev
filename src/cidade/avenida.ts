// Trajetória: as três empresas, na mesma ordem do texto (a atual primeiro).
import * as THREE from 'three';
import { Montador, caixa, caixaR, cilindro, esfera, torno } from '../viagem/modelagem';
import { VERDE, ancora, forte, letreiro, placa, sala, type Kit, type Lugar } from './base';

export const EMPRESAS = [-24, -9, 3];

export function criaAvenida({ r, MAT, textos }: Kit): Lugar[] {
  const ESC = '#26332d';
  // O hub da empresa: seis áreas numa parede só.
  const hub = (c: CanvasRenderingContext2D, l: number, a: number) => {
    c.fillStyle = '#06110d';
    c.fillRect(0, 0, l, a);
    const m = 16, w = (l - m * 4) / 3, h = (a - m * 3) / 2, cores = ['#4ade80', '#f2c14e', '#5fc4dc', '#f08a5d', '#a7f3c8', '#4ade80'];
    for (let i = 0; i < 6; i++) {
      const x = m + (i % 3) * (w + m), y = m + Math.floor(i / 3) * (h + m), px = x + 20, pw = w - 40, base = y + h - 20, ph = h - 78;
      c.fillStyle = '#0e231b';
      c.beginPath(); c.roundRect(x, y, w, h, 16); c.fill();
      c.fillStyle = '#d6ecdf';
      c.fillRect(px, y + 20, pw * [0.42, 0.3, 0.5, 0.36, 0.46, 0.32][i], 11);
      c.fillStyle = '#34564a';
      c.fillRect(px, y + 38, pw * 0.24, 7);
      c.fillStyle = c.strokeStyle = cores[i];
      c.lineWidth = 7;
      c.lineJoin = 'round';
      if (i === 0) for (let k = 0; k < 9; k++) { const v = (0.3 + 0.68 * Math.abs(Math.sin(k * 1.7 + 2))) * ph; c.globalAlpha = k % 3 === 1 ? 1 : 0.45; c.fillRect(px + (k * pw) / 9, base - v, pw / 13, v); }
      if (i === 1) { const r = ph / 2, cx = px + r, cy = base - r; c.lineWidth = r * 0.42; for (const [de, ate, o] of [[0, 3.6, 1], [3.7, 5.1, 0.5], [5.2, 6.18, 0.25]]) { c.globalAlpha = o; c.beginPath(); c.arc(cx, cy, r * 0.78, de - 1.57, ate - 1.57); c.stroke(); } for (let k = 0; k < 3; k++) { c.globalAlpha = [1, 0.5, 0.25][k]; c.fillRect(px + r * 2.3, base - ph + 14 + k * 30, pw - r * 2.3, 11); } }
      if (i === 2 || i === 4) {
        c.beginPath();
        for (let k = 0; k <= 24; k++) c.lineTo(px + (k / 24) * pw, base - ph * (0.18 + 0.5 * (k / 24) + 0.16 * Math.sin(k * (i === 2 ? 0.9 : 1.5)) + (i === 4 ? 0.1 * Math.sin(k * 0.5) : 0)));
        c.stroke(); c.lineTo(px + pw, base); c.lineTo(px, base); c.globalAlpha = 0.16; c.fill();
      }
      if (i === 3) for (let k = 0; k < 6; k++) { c.globalAlpha = 0.9; c.beginPath(); c.arc(px + 7, base - ph + 12 + (k * ph) / 6, 6, 0, 7); c.fill(); c.globalAlpha = 0.28; c.fillRect(px + 26, base - ph + 7 + (k * ph) / 6, (pw - 26) * (0.55 + 0.4 * Math.abs(Math.sin(k * 2.3))), 10); }
      if (i === 5) for (let k = 0; k < 32; k++) { c.globalAlpha = 0.15 + 0.85 * Math.abs(Math.sin(k * 1.37)) ** 2; c.fillRect(px + (k % 8) * (pw / 8), base - ph + Math.floor(k / 8) * (ph / 4), pw / 8 - 6, ph / 4 - 6); }
      c.globalAlpha = 1;
    }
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
      // Parede ripada atrás do telão.
      for (let i = 0; i < 40; i++) M.poe('fosco', caixa(0.13, 4.5, 0.08), i % 2 ? '#8a6040' : '#7a5236', [-5.3 + i * 0.272, 2.3, -6.86]);
      M.poe('ferro', caixaR(6.1, 3.02, 0.12, 0.05), '#0d1613', [-0.5, 2.5, -6.74]);
      // Três mesas de trabalho, com tela, teclado e cadeira.
      for (const [dx, dz, g] of [[0.7, -4.5, 0.12], [3.5, -4.5, -0.1], [3.2, -2.2, -0.18]] as const) M.em([dx, 0, dz], [0, g, 0], 1, () => {
        M.poe('tinta', caixaR(1.9, 0.06, 0.85, 0.02), '#d9b98a', [0, 0.78, 0]);
        for (const s of [-0.85, 0.85]) M.poe('ferro', caixa(0.05, 0.76, 0.7), ESC, [s, 0.38, 0]);
        for (const s of [-0.42, 0.42]) {
          M.poe('ferro', caixaR(0.76, 0.48, 0.04, 0.015), '#131c18', [s, 1.2, -0.2], [0, -s * 0.35, 0]);
          M.poe('ferro', caixa(0.05, 0.2, 0.05), ESC, [s, 0.88, -0.22]);
          M.poe('aceso', caixa(0.7, 0.42, 0.005), forte('#0c2a1d', 1.4), [s, 1.2, -0.176], [0, -s * 0.35, 0]);
          for (let k = 0; k < 5; k++) M.poe('aceso', caixa(0.2 + r() * 0.34, 0.025, 0.004), forte(r.de(['#4ade80', '#a7f3c8', '#f2c14e', '#5fc4dc']), 1.1), [s - 0.06, 1.33 - k * 0.065, -0.17], [0, -s * 0.35, 0]);
        }
        M.poe('tinta', caixaR(0.5, 0.025, 0.17, 0.01), '#e6e2d6', [-0.1, 0.825, 0.18]);
        M.poe('tinta', cilindro(0.04, 0.035, 0.1, 14), r.de(['#4ade80', '#f2c14e', '#e8e2d2']), [0.7, 0.86, 0.12]);
        M.poe('tinta', caixaR(0.5, 0.08, 0.48, 0.04), '#1f5a43', [0.1, 0.5, 0.75]);
        M.poe('tinta', caixaR(0.48, 0.58, 0.07, 0.04), '#1f5a43', [0.1, 0.86, 1.02], [0.1, 0, 0]);
        M.poe('ferro', cilindro(0.03, 0.03, 0.4, 8), '#9aa69f', [0.1, 0.27, 0.75]);
        M.poe('ferro', cilindro(0.26, 0.28, 0.04, 20), ESC, [0.1, 0.08, 0.75]);
      });
      M.poe('fosco', caixaR(5.6, 0.02, 3.4, 0.01), '#2f6b52', [2.2, 0.06, -3.2]);
      for (const dx of [-3.4, -0.6, 2.2]) { M.poe('ferro', cilindro(0.012, 0.012, 1.3, 6), ESC, [dx, 3.95, -3.2]); M.poe('tinta', torno([[0.05, 0.24], [0.1, 0.2], [0.3, 0.03], [0.32, 0]], 28), '#e0b23c', [dx, 3.1, -3.2]); M.poe('aceso', esfera(0.09, 16, 10), forte('#ffe6b8', 5), [dx, 3.14, -3.2]); }
      M.poe('vidro', caixa(4.6, 4.3, 0.05), '#bfe6d6', [-3.1, 2.2, -0.15]);
      M.poe('vidro', caixa(4.6, 4.3, 0.05), '#bfe6d6', [3.1, 2.2, -0.15]);
      for (const dx of [-5.3, -0.8, 0.8, 5.3]) M.poe('ferro', caixa(0.07, 4.5, 0.09), ESC, [dx, 2.25, -0.15]);
    });
    M.monta(torre, MAT);
    const telao = placa(5.9, 2.82, 170, hub, 1.25);
    telao.position.set(x - 0.5, 2.5, -6.67);
    torre.add(telao);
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
    // Bulbo redondo que afina até o soquete.
    const bulbo = Array.from({ length: 13 }, (_, k) => { const an = (k / 12) * 2.45; return [Math.sin(an) * 0.17, -Math.cos(an) * 0.17] as [number, number]; });
    const g = torno([...bulbo, [0.075, 0.18], [0.066, 0.21]], 32), soquete = cilindro(0.07, 0.066, 0.12, 20), escuro = new THREE.MeshBasicMaterial({ color: '#17130d' });
    for (let i = 0; i < 15; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff' }));
      const y = 2.35 + ((i * 7) % 5) * 0.22;
      m.position.set(x - 3.6 + i * 0.515, y, -0.9 - ((i * 3) % 4) * 0.55);
      const f = new THREE.Mesh(cilindro(0.012, 0.012, 3.8 - y, 5), escuro), s = new THREE.Mesh(soquete, escuro);
      s.position.set(m.position.x, y + 0.265, m.position.z);
      f.position.set(m.position.x, (3.8 + y) / 2 + 0.1, m.position.z);
      eletrica.add(m, f, s);
      lampadas.push({ m, f: i });
    }
    const n = letreiro(textos.empresas[2], 0.78, '#ffe2a8', 1.8);
    n.position.set(x, 4.44, 0.33);
    eletrica.add(n);
  }

  const calor = new THREE.Color('#ffc774');
  return [
    { grupo: torre, x: EMPRESAS[0], portas: { painel: { no: ancora(torre, [EMPRESAS[0] - 0.5, 2.5, -6.655]), l: 5.9, a: 2.82, tipo: 'tela' } }, luzes: [{ p: [EMPRESAS[0] - 2, 3.6, -3], cor: '#e9f7e6', forca: 26, alcance: 10 }, { p: [EMPRESAS[0] + 3, 3.4, -3.4], cor: '#8df0b8', forca: 17, alcance: 9 }] },
    { grupo: loja, x: EMPRESAS[1], portas: { computador: { no: ancora(loja, [EMPRESAS[1], 1.25, -1.225]), l: 0.74, a: 0.55, tipo: 'tela', cor: '#7fd3e6' } }, luzes: [{ p: [EMPRESAS[1], 3.2, -1.6], cor: '#cdeefa', forca: 24, alcance: 9 }] },
    {
      grupo: eletrica, x: EMPRESAS[2],
      // A oitava lâmpada, no meio da loja.
      portas: { lampada: { no: ancora(eletrica, [EMPRESAS[2] - 3.6 + 8 * 0.515, 2.56, -0.72]), l: 0.33, a: 0.33, disco: true, tipo: 'vidro', cor: '#ffc774' } },
      luzes: [{ p: [EMPRESAS[2], 2.9, -1.5], cor: '#ffc87a', forca: 30, alcance: 9 }],
      anima({ tempo }) {
        lampadas.forEach(({ m, f }) => (m.material as THREE.MeshBasicMaterial).color.copy(calor).multiplyScalar(2.1 + 0.8 * Math.sin(tempo * 1.4 + f * 0.7)));
      },
    },
  ];
}
