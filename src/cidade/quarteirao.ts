// Projetos: quatro lojas na mesma calçada, uma por projeto em destaque.
import * as THREE from 'three';
import { BOCA, criaForja } from '../viagem/forja';
import { quadroDaSimulacao } from '../viagem/roteiro';
import { Simulacao } from '../viagem/simulacao';
import { Montador, V, caixa, caixaR, cilindro, esfera, mistura, rosca, torno, tubo, type P3 } from '../viagem/modelagem';
import { suave } from '../viagem/roteiro';
import { FONTE, VERDE, ancora, forte, letreiro, monitor, placa, respira, sala, type Kit, type Lugar } from './base';

/** Na ordem em que aparecem na página. */
export const LOJAS: Record<string, number> = { flowforge: 22, 'm-lens': 33, 'conta-aberta': 44, zapbebidas: 55 };
const ESC = '#26332d';

function nomeNaFachada(grupo: THREE.Group, txt: string, x: number, cor: string, altura = 0.86) {
  const n = letreiro(txt, altura, cor, 1.8, 780);
  n.position.set(x, 4.84, 0.33);
  grupo.add(n);
}

/* ---- FlowForge: a oficina, funcionando sozinha ---- */
async function flowforge(k: Kit, renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera): Promise<Lugar> {
  const x = LOJAS.flowforge, grupo = new THREE.Group(), M = new Montador();
  M.em([x, 0, 0], [0, 0, 0], 1, () => sala(M, { l: 9.6, a: 4.2, p: 5.1, parede: '#4a3a34', piso: '#3a4642', fachada: '#7d4636', cima: 3.8 }));
  M.monta(grupo, k.MAT);
  nomeNaFachada(grupo, 'FlowForge', x, '#ffd9b0');
  const forja = await criaForja(renderer, { fila: 'RabbitMQ', seu: '', recusado: '' }, { corPagina: new THREE.Color('#000'), leve: true, diorama: true });
  forja.cena.scale.setScalar(0.4);
  forja.cena.position.set(x + 0.4, 0, -2.25);
  grupo.add(forja.cena);
  const sim = new Simulacao();
  let proximo = 0;
  return {
    grupo, x,
    portas: { boca: { no: ancora(forja.cena, [BOCA.x - 0.06, BOCA.y, 0], [0, -Math.PI / 2, 0]), l: 2.46 * 0.4, a: 2.46 * 0.4, disco: true, tipo: 'vidro', cor: '#ff7a2c' } },
    luzes: [
      { p: [x + 3.7, 1.3, -2.2], cor: '#ff8f4a', forca: 15, alcance: 7 },
      { p: [x - 1, 3.4, -1.4], cor: '#ffdcb4', forca: 27, alcance: 9 },
      { p: [x - 1.3, 1.6, -3.4], cor: '#5cf09a', forca: 6, alcance: 5 },
    ],
    anima({ dt, tempo }) {
      if ((proximo -= dt) <= 0) {
        proximo = 2.6;
        if (sim.ativas().length < 5) sim.enviar({ auto: true });
      }
      sim.passo(dt);
      sim.drena();
      forja.desenha(quadroDaSimulacao(sim), dt, tempo, false, camera, 800);
    },
  };
}

/* ---- M Lens: a lente passa e a tabela se arruma ---- */
function mlens({ r, MAT, telas }: Kit): Lugar {
  const x = LOJAS['m-lens'], grupo = new THREE.Group(), M = new Montador();
  M.em([x, 0, 0], [0, 0, 0], 1, () => {
    sala(M, { l: 9.6, a: 4.2, p: 5.4, parede: '#24505c', piso: '#54696a', fachada: '#2f6472', cima: 5.7 });
    // Bancada inclinada.
    M.em([0, 1.18, -2.3], [0.5, 0, 0], 1, () => {
      M.poe('tinta', caixaR(6.3, 0.14, 2.7, 0.05), '#173238', [0, -0.1, 0]);
      M.poe('latao', caixaR(6.45, 0.06, 2.85, 0.02), '#8fb9b4', [0, -0.18, 0]);
    });
    for (const dx of [-2.7, 2.7]) for (const z of [-3.2, -1.5]) M.poe('ferro', caixa(0.12, z < -2 ? 1.5 : 0.6, 0.12), ESC, [dx, z < -2 ? 0.75 : 0.3, z]);
    M.poe('ferro', caixaR(7.6, 0.12, 0.16, 0.03), '#9ab0ad', [0, 3.75, -2.2]);
    for (const dx of [-3.7, 3.7]) M.poe('ferro', caixa(0.1, 0.5, 0.1), ESC, [dx, 4, -2.2]);
    // Moldura da tela e painel das oito regras.
    M.poe('ferro', caixaR(4.5, 2.35, 0.1, 0.04), '#101a1c', [-1.7, 2.75, -5.24]);
    M.poe('tinta', caixaR(1.7, 2.3, 0.12, 0.05), '#173238', [2.6, 2.7, -5.24]);
    for (let i = 0; i < 8; i++) M.poe('fosco', caixaR(0.95, 0.07, 0.02, 0.01), '#7fa6a4', [2.75, 3.62 - i * 0.26, -5.16]);
    // Frascos na prateleira lateral.
    for (const y of [1.3, 2.3]) {
      M.poe('tinta', caixa(0.5, 0.05, 3), '#7d5a3c', [4.45, y, -3.2]);
      for (let i = 0; i < 6; i++) {
        const z = -4.4 + i * 0.48, c = r.de(['#4ade80', '#f2c14e', '#5fc4dc', '#e97b5a']);
        M.poe('aceso', torno([[0, 0.02], [0.13, 0.03], [0.14, 0.12], [0.07, 0.2], [0, 0.2]], 16), forte(c, 0.9), [4.42, y + 0.03, z]);
        M.poe('vidro', torno([[0, 0], [0.16, 0.01], [0.17, 0.16], [0.05, 0.34], [0.05, 0.46], [0.07, 0.47]], 16), '#dff5f2', [4.42, y + 0.03, z]);
      }
    }
  });
  M.monta(grupo, MAT);
  nomeNaFachada(grupo, 'M Lens', x, '#bdf0ff');
  const capa = monitor(telas['m-lens'], 4.3, 2.15, 1.15);
  capa.position.set(x - 1.7, 2.75, -5.18);
  grupo.add(capa);
  const luzinhas = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(esfera(0.065, 12, 8), new THREE.MeshBasicMaterial());
    m.position.set(x + 2.1, 3.62 - i * 0.26, -5.14);
    grupo.add(m);
    return m;
  });

  /* as células: tortas à direita da lente, em coluna à esquerda */
  const COL = 16, LIN = 6, mesa = new THREE.Group();
  mesa.position.set(x, 1.18, -2.3);
  mesa.rotation.x = 0.5;
  const celulas = new THREE.InstancedMesh(caixaR(0.3, 0.1, 0.24, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.4 }), COL * LIN);
  celulas.castShadow = celulas.receiveShadow = true;
  const dado = Array.from({ length: COL * LIN }, (_, i) => ({ c: i % COL, l: Math.floor(i / COL), dx: r.entre(-0.22, 0.22), dz: r.entre(-0.2, 0.2), g: r.entre(-1.5, 1.5), y: r() * 0.16, ok: 0 }));
  mesa.add(celulas);
  const lente = new THREE.Group();
  {
    const L = new Montador();
    L.poe('latao', rosca(0.98, 0.09, 14, 56), '#7fd6b0', [0, 0, 0], [Math.PI / 2, 0, 0]);
    L.poe('latao', rosca(0.86, 0.03, 10, 56), '#e8fff4', [0, 0.02, 0], [Math.PI / 2, 0, 0]);
    L.poe('vidro', torno([[0, 0.12], [0.4, 0.1], [0.7, 0.05], [0.88, 0]], 40), '#d8fff0');
    L.poe('ferro', tubo([[0, 0.02, -0.98], [0, 0.5, -1.45], [0, 1.5, -1.25], [0, 2.2, -1.15]], 0.06, 24, 10), '#9ab0ad');
    L.poe('tinta', caixaR(0.4, 0.3, 0.34, 0.06), '#1f5f48', [0, 2.2, -1.15]);
    L.monta(lente, MAT, false);
  }
  lente.position.y = 0.62;
  mesa.add(lente);
  grupo.add(mesa);
  const portas = { lente: { no: ancora(lente, [0, 0.14, 0], [-Math.PI / 2, 0, 0]), l: 1.74, a: 1.74, disco: true, tipo: 'vidro' as const, cor: '#7fe3c0' } };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), um = V(1, 1, 1), p = V(0, 0, 0);
  const cru = new THREE.Color('#6f7f80'), certo = [new THREE.Color('#4ade80'), new THREE.Color('#e8f2ea'), new THREE.Color('#5fc4dc')], c = new THREE.Color();
  return {
    grupo, x, portas,
    luzes: [
      { p: [x - 0.5, 3.6, -1.2], cor: '#dff6ff', forca: 24, alcance: 8 },
      { p: [x + 3, 2.4, -3.6], cor: '#7fe3c0', forca: 9, alcance: 6 },
    ],
    anima({ dt, tempo }) {
      const v = (tempo * 0.13) % 1, lx = mistura(-3, 3, suave(0.04, 0.8, v)), volta = v > 0.86;
      lente.position.x = volta ? mistura(3, -3, suave(0.86, 1, v)) : lx;
      dado.forEach((d, i) => {
        const cx = (d.c - (COL - 1) / 2) * 0.37;
        const meta = volta ? 0 : cx < lx ? 1 : 0;
        d.ok += (meta - d.ok) * (1 - Math.exp(-dt * (volta ? 3 : 7)));
        const t = 1 - d.ok;
        p.set(cx + d.dx * t, 0.03 + d.y * t + Math.sin(d.ok * Math.PI) * 0.2, (d.l - (LIN - 1) / 2) * 0.38 + d.dz * t);
        celulas.setMatrixAt(i, m4.compose(p, q.setFromEuler(eu.set(d.dz * t * 2, d.g * t, d.dx * t * 2)), um));
        celulas.setColorAt(i, c.lerpColors(cru, certo[d.l === 0 ? 0 : d.c % 5 === 4 ? 2 : 1], d.ok));
      });
      celulas.instanceMatrix.needsUpdate = true;
      celulas.instanceColor!.needsUpdate = true;
      luzinhas.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.set(VERDE).multiplyScalar(!volta && v * 9.4 > i + 0.6 ? 3 : 0.2));
    },
  };
}

/* ---- Conta Aberta: o carro se abre e mostra o que a mensalidade cobre ---- */
function contaAberta({ r, MAT, telas, textos }: Kit): Lugar {
  const x = LOJAS['conta-aberta'], grupo = new THREE.Group(), M = new Montador();
  const LATA = '#2fae66', CLARO = '#e6efe6';
  M.em([x, 0, 0], [0, 0, 0], 1, () => {
    sala(M, { l: 9.6, a: 4.2, p: 5.4, parede: '#dbe6da', lado: '#c4d4c6', piso: '#98a598', fachada: '#e4ece2', cima: 3.8 });
    for (let i = 0; i < 9; i++) M.poe('fosco', caixa(0.12, 0.011, 4.6), i % 2 ? '#c7d0c2' : '#8c9a8c', [-4.2 + i * 1.05, 0.055, -2.7]);
    // Plataforma do elevador e os dois pilares.
    M.poe('tinta', cilindro(2.35, 2.45, 0.16, 48), '#1c4a33', [0.75, 0.1, -2.7]);
    M.poe('aceso', rosca(2.38, 0.03, 8, 60), forte(VERDE, 2.6), [0.75, 0.18, -2.7], [Math.PI / 2, 0, 0]);
    // Painel de ferramentas, pneus e carrinho.
    M.poe('tinta', caixaR(3, 1.7, 0.08, 0.03), '#1c4a33', [2.6, 2.75, -5.26]);
    for (let i = 0; i < 9; i++) M.poe('ferro', caixaR(0.09, r.entre(0.5, 1.1), 0.06, 0.02), r.de(['#c7d3cb', '#d8b060', '#8fa39a']), [1.35 + i * 0.31, 2.8 + r.entre(-0.1, 0.1), -5.18], [0, 0, r.entre(-0.1, 0.1)]);
    for (let i = 0; i < 4; i++) M.poe('fosco', rosca(0.3, 0.13, 10, 28), '#1b211e', [4, 0.2 + i * 0.25, -4.3], [Math.PI / 2, 0, 0]);
    M.poe('tinta', caixaR(0.9, 0.95, 0.55, 0.05), '#d8b060', [4, 0.62, -1.4]);
    for (let i = 0; i < 4; i++) M.poe('ferro', caixa(0.7, 0.03, 0.02), ESC, [4, 0.34 + i * 0.2, -1.12]);
    for (let i = 0; i < 4; i++) M.poe('aceso', caixa(1.5, 0.04, 0.12), forte('#f2fff4', 3), [-3.3 + i * 2.2, 4.16, -2.4]);
    // Suporte do celular.
    M.em([-3.15, 1.66, -2.5], [0, 0.42, 0], 1, () => {
      M.poe('ferro', caixaR(1.52, 3, 0.14, 0.13, 4), '#101a15', [0, 0, 0]);
      M.poe('ferro', caixaR(1, 0.14, 0.8, 0.04), ESC, [0, -1.56, -0.1]);
    });
  });
  M.monta(grupo, MAT);
  nomeNaFachada(grupo, 'Conta Aberta', x, '#25d06c');
  const cel = monitor(telas['conta-aberta'], 1.38, 2.84, 1.05);
  cel.position.set(x - 3.15, 1.66, -2.5).add(V(Math.sin(0.42) * 0.075, 0, Math.cos(0.42) * 0.075));
  cel.rotation.y = 0.42;
  grupo.add(cel);

  /* o carro, em partes que se afastam */
  const carro = new THREE.Group();
  carro.position.set(x + 0.75, 0.2, -2.7);
  grupo.add(carro);
  const partes: { g: THREE.Group; de: THREE.Vector3; vai: THREE.Vector3; gira: number }[] = [];
  const parte = (de: P3, vai: P3, gira: number, fn: (m: Montador) => void) => {
    const g = new THREE.Group(), m = new Montador();
    fn(m);
    m.monta(g, MAT);
    carro.add(g);
    partes.push({ g, de: V(...de), vai: V(...vai), gira });
    return g;
  };
  const chapa = (f: THREE.Shape, larg: number, ch = 0.06) => {
    const g = new THREE.ExtrudeGeometry(f, { depth: larg - ch * 2, bevelEnabled: true, bevelSize: ch, bevelThickness: ch, bevelOffset: -ch, bevelSegments: 3, curveSegments: 18 });
    g.translate(0, 0, -larg / 2 + ch);
    return g;
  };
  parte([0, 0, 0], [0, 0, 0], 0, (m) => {
    const f = new THREE.Shape();
    f.moveTo(-1.78, 0.3); f.lineTo(-1.5, 0.3); f.absarc(-1.08, 0.33, 0.42, Math.PI, 0, true); f.lineTo(0.68, 0.3); f.absarc(1.1, 0.33, 0.42, Math.PI, 0, true);
    f.lineTo(1.84, 0.32); f.quadraticCurveTo(1.92, 0.62, 1.78, 0.78); f.lineTo(0.92, 0.9); f.lineTo(-1.72, 0.96); f.quadraticCurveTo(-1.88, 0.7, -1.78, 0.3);
    m.poe('tinta', chapa(f, 1.62), LATA);
    m.poe('fosco', caixa(1.5, 0.1, 1.2), '#1b211e', [0, 0.34, 0]);
    const PRETO = '#161c19';
    // Cabine e cofre do motor abertos: sem eles, o carro desmontado parece um bloco.
    m.poe('fosco', caixaR(2.36, 0.03, 1.4, 0.012), '#0f1512', [-0.42, 0.94, 0], [0, 0, -0.023]);
    m.poe('tinta', caixaR(2.2, 0.03, 1.26, 0.012), '#1d3a2d', [-0.42, 0.95, 0], [0, 0, -0.023]);
    m.poe('fosco', caixaR(0.3, 0.2, 1.36, 0.05), '#1a2a23', [0.66, 1, 0], [0, 0, -0.2]);
    m.poe('ferro', rosca(0.15, 0.022, 8, 28), '#0f1512', [0.42, 1.12, 0.36], [0, Math.PI / 2 - 0.35, 0]);
    m.poe('fosco', caixaR(0.76, 0.03, 1.3, 0.012), '#0c100e', [1.32, 0.85, 0], [0, 0, -0.139]);
    for (const z of [-0.5, 0.5]) m.poe('ferro', caixaR(0.6, 0.04, 0.07, 0.015), '#7f8d85', [1.32, 0.865, z], [0, 0, -0.139]);
    m.poe('ferro', caixaR(0.05, 0.05, 1.1, 0.015), '#7f8d85', [1.68, 0.815, 0]);
    // Para-choques, grade, soleiras e caixas de roda.
    m.poe('fosco', caixaR(0.16, 0.2, 1.7, 0.06), PRETO, [1.84, 0.4, 0]);
    m.poe('fosco', caixaR(0.14, 0.2, 1.7, 0.06), PRETO, [-1.8, 0.4, 0]);
    m.poe('fosco', caixaR(0.05, 0.12, 0.72, 0.03), PRETO, [1.86, 0.62, 0]);
    for (let i = 0; i < 3; i++) m.poe('ferro', caixaR(0.02, 0.012, 0.66, 0.004), '#c7d3cb', [1.888, 0.585 + i * 0.035, 0]);
    m.poe('fosco', caixaR(0.02, 0.1, 0.36, 0.01), '#e8eee6', [1.925, 0.42, 0]);
    for (const z of [-0.8, 0.8]) {
      m.poe('fosco', caixaR(1.4, 0.1, 0.07, 0.03), PRETO, [0, 0.34, z]);
      for (const dx of [-1.08, 1.1]) { m.poe('fosco', rosca(0.43, 0.04, 8, 30, Math.PI), PRETO, [dx, 0.33, z]); m.poe('fosco', cilindro(0.4, 0.4, 0.02, 30), '#0a0d0b', [dx, 0.36, z * 0.985], [Math.PI / 2, 0, 0]); }
      m.poe('tinta', caixaR(2.7, 0.018, 0.012, 0.004), '#1c7f48', [0, 0.74, z * 1.018]);
    }
    for (const z of [-0.6, 0.6]) { m.poe('aceso', caixaR(0.05, 0.13, 0.32, 0.02), forte('#fff4d6', 3.4), [1.86, 0.62, z * 0.95]); m.poe('aceso', caixaR(0.05, 0.16, 0.26, 0.02), forte('#ff4433', 2), [-1.8, 0.7, z * 0.98]); }
    for (const dx of [-0.75, 0.15]) for (const z of [-0.36, 0.36]) { m.poe('fosco', caixaR(0.5, 0.16, 0.5, 0.06), '#28483a', [dx, 0.98, z]); m.poe('fosco', caixaR(0.14, 0.55, 0.48, 0.06), '#28483a', [dx - 0.24, 1.22, z], [0, 0, 0.15]); }
  });
  // Teto e vidros.
  const teto = parte([0, 0, 0], [-0.25, 1.05, -0.35], 0.05, (m) => {
    const v = new THREE.Shape();
    v.moveTo(-1.62, 0.94); v.lineTo(-1.35, 1.42); v.quadraticCurveTo(-1.2, 1.55, -0.9, 1.56); v.lineTo(0.05, 1.54); v.quadraticCurveTo(0.25, 1.52, 0.4, 1.38); v.lineTo(0.98, 0.9);
    m.poe('tinta', chapa(v, 1.36, 0.05), '#12302a');
    m.poe('tinta', caixaR(1.5, 0.08, 1.42, 0.04), LATA, [-0.5, 1.57, 0]);
    for (const z of [-0.69, 0.69]) { m.poe('tinta', caixaR(0.09, 0.66, 0.05, 0.02), LATA, [-0.42, 1.24, z]); m.poe('tinta', caixaR(0.08, 0.78, 0.05, 0.02), LATA, [0.68, 1.2, z], [0, 0, 0.88]); m.poe('tinta', caixaR(0.1, 0.66, 0.05, 0.02), LATA, [-1.48, 1.22, z], [0, 0, -0.48]); }
  });
  const capo = parte([1.3, 0.88, 0], [0.28, 0.98, 0.1], 0.5, (m) => m.poe('tinta', caixaR(0.92, 0.06, 1.44, 0.03), LATA, [0, 0, 0], [0, 0, -0.13]));
  const motor = parte([1.28, 0.6, 0], [0.42, 0.5, 1.05], 0.4, (m) => {
    m.poe('ferro', caixaR(0.56, 0.36, 0.66, 0.05), '#8d9a93'); m.poe('tinta', caixaR(0.46, 0.12, 0.56, 0.04), '#c4553a', [0, 0.23, 0]);
    for (let i = 0; i < 4; i++) m.poe('latao', cilindro(0.045, 0.045, 0.1, 12), '#d8b060', [0, 0.32, -0.2 + i * 0.135]);
    for (let i = 0; i < 3; i++) m.poe('ferro', cilindro(0.1, 0.1, 0.05, 20), ESC, [0.31, -0.05 + (i % 2) * 0.16, -0.2 + i * 0.2], [0, 0, Math.PI / 2]);
  });
  const porta = parte([-0.1, 0.63, 0.83], [-0.65, 0.2, 1.25], -0.35, (m) => { m.poe('tinta', caixaR(0.92, 0.56, 0.07, 0.04), LATA); m.poe('latao', caixaR(0.18, 0.04, 0.05, 0.015), CLARO, [-0.3, 0.14, 0.05]); m.poe('fosco', caixaR(0.74, 0.34, 0.03, 0.03), '#1a2a23', [0, -0.02, -0.05]); m.poe('tinta', caixaR(0.12, 0.13, 0.17, 0.04), LATA, [0.42, 0.33, 0.1]); });
  const rodas = ([[-1.08, 0.8], [1.1, 0.8], [-1.08, -0.8], [1.1, -0.8]] as const).map(([dx, z], i) =>
    parte([dx, 0.33, z], [i % 2 ? 0.34 : -0.6, i === 1 ? -0.02 : 0.02, z > 0 ? (i ? 1.2 : 0.75) : -0.5], 0, (m) => {
      m.poe('fosco', rosca(0.25, 0.1, 12, 32), '#171c19'); m.poe('ferro', cilindro(0.2, 0.2, 0.1, 24), '#c7d3cb', [0, 0, 0], [Math.PI / 2, 0, 0]);
      for (let j = 0; j < 5; j++) m.poe('ferro', caixaR(0.07, 0.34, 0.04, 0.01), '#7f8d85', [0, 0, 0.05], [0, 0, (j * Math.PI * 2) / 5]);
    }),
  );

  /* etiquetas: o que a mensalidade cobre */
  const etiquetas = ([[teto, 0.1, 1.95], [capo, 0.25, 0.34], [motor, 0.2, 0.62], [porta, -0.1, 0.62], [rodas[1], 0.1, 0.42]] as const).map(([g, dx, dy], i) => {
    const txt = textos.custos[i] ?? '';
    const p = placa(1.12, 0.315, 340, (c, l, a) => {
      c.clearRect(0, 0, l, a);
      c.font = `700 46px ${FONTE}`;
      c.textBaseline = 'middle';
      // A etiqueta tem o tamanho do texto, no centro da placa.
      const larg = Math.min(l - 4, c.measureText(txt).width + 84), x0 = (l - larg) / 2;
      c.fillStyle = '#f3fff6';
      c.beginPath(); c.roundRect(x0, 8, larg, a - 16, (a - 16) / 2); c.fill();
      c.fillStyle = '#0f7a3f';
      c.beginPath(); c.arc(x0 + 32, a / 2, 9, 0, 7); c.fill();
      c.fillStyle = '#0c2417';
      c.fillText(txt, x0 + 54, a / 2 + 3, larg - 74);
    }, 0.95);
    p.material.transparent = true;
    const no = new THREE.Group();
    no.add(p);
    p.position.y = 0.16;
    grupo.add(no);
    return { no, g, dx, dy };
  });
  const meta = V(0, 0, 0);
  let abre = 0;
  return {
    grupo, x,
    portas: { totem: { no: ancora(cel, [0, 0, 0.012]), l: 1.38, a: 2.84, tipo: 'tela' } },
    luzes: [
      { p: [x + 0.4, 3.7, -1.3], cor: '#f0fff2', forca: 17, alcance: 9 },
      { p: [x - 3, 2.4, -0.8], cor: '#8df0b8', forca: 9, alcance: 6 },
    ],
    anima({ dt, tempo, u }) {
      const quer = suave(0.12, 0.6, u) * (1 - suave(1.25, 1.75, u));
      abre += (quer - abre) * (1 - Math.exp(-dt * 5));
      carro.rotation.y = mistura(-0.5, -0.12, abre) + Math.sin(tempo * 0.35) * 0.05;
      partes.forEach(({ g, de, vai, gira }, i) => {
        g.position.copy(de).addScaledVector(vai, abre);
        if (i) g.position.y += Math.sin(tempo * 1.1 + i) * 0.025 * abre;
        g.rotation.z = i === 2 ? gira * abre : 0;
        g.rotation.y = i === 2 ? 0 : gira * abre;
      });
      etiquetas.forEach(({ no, g, dx, dy }, i) => {
        const s = suave(0.35 + i * 0.1, 0.6 + i * 0.1, abre);
        g.getWorldPosition(meta);
        no.position.set(meta.x + dx, meta.y + dy, meta.z + 0.25);
        no.scale.setScalar(Math.max(s, 0.001));
        no.visible = s > 0.01;
      });
    },
  };
}

/* ---- ZapBebidas: a distribuidora com pedido entrando pelo WhatsApp ---- */
function zapbebidas({ r, MAT, telas, textos }: Kit): Lugar {
  const x = LOJAS.zapbebidas, grupo = new THREE.Group(), M = new Montador();
  const garrafa = torno([[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.26], [0.06, 0.33], [0.028, 0.4], [0.026, 0.5], [0.034, 0.51], [0.034, 0.53], [0, 0.53]], 14);
  const lata = torno([[0, 0], [0.06, 0], [0.068, 0.02], [0.068, 0.2], [0.055, 0.23], [0, 0.23]], 14);
  M.em([x, 0, 0], [0, 0, 0], 1, () => {
    sala(M, { l: 9.6, a: 4.2, p: 5.4, parede: '#b4702c', lado: '#a05f28', piso: '#b3ab94', fachada: '#d99a2b', cima: 1.9 });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) M.poe('fosco', caixa(0.95, 0.011, 0.88), '#8f8a76', [-4.28 + i * 0.95, 0.055, -4.9 + j * 0.88]);
    // Prateleiras com garrafas.
    for (let k = 0; k < 4; k++) {
      const y = 0.65 + k * 0.82;
      M.poe('tinta', caixaR(4.3, 0.07, 0.6, 0.02), '#8a5f3a', [2.35, y, -4.95]);
      for (let i = 0; i < 20; i++) {
        const c = ['#7a4316', '#1f7a45', '#b8d8c8', '#a2352a', '#c98a2b'][(Math.floor(i / 4) + k) % 5];
        M.poe('tinta', garrafa, c, [0.42 + i * 0.2, y + 0.035, -4.95 + (i % 2) * 0.12]);
        M.poe('fosco', cilindro(0.082, 0.082, 0.12, 14, true), '#efe8d2', [0.42 + i * 0.2, y + 0.2, -4.95 + (i % 2) * 0.12]);
      }
      M.poe('aceso', caixa(4.2, 0.025, 0.03), forte('#ffe2b0', 2.6), [2.35, y + 0.7, -4.72]);
    }
    // Geladeira de vidro.
    M.poe('tinta', caixaR(2.5, 3.3, 0.9, 0.05), '#174f33', [-1.35, 1.7, -4.85]);
    M.poe('aceso', caixa(2.2, 2.75, 0.02), forte('#cff5ff', 0.85), [-1.35, 1.72, -4.44]);
    for (let k = 0; k < 5; k++) {
      M.poe('ferro', caixa(2.2, 0.03, 0.3), '#9fb3ad', [-1.35, 0.45 + k * 0.53, -4.3]);
      for (let i = 0; i < 14; i++) M.poe('tinta', lata, ['#d8b030', '#c4352a', '#1f7a45', '#e8ece8', '#2b5aa0'][(Math.floor(i / 3) + k) % 5], [-2.36 + i * 0.155, 0.465 + k * 0.53, -4.28]);
    }
    M.poe('vidro', caixa(2.3, 2.85, 0.03), '#d8fbff', [-1.35, 1.72, -4.1]);
    for (const dx of [-2.52, -1.35, -0.18]) M.poe('ferro', caixa(0.06, 2.95, 0.07), '#d5e0da', [dx, 1.72, -4.08]);
    // Balcão com o celular de atendimento.
    M.poe('tinta', caixaR(4.2, 1.05, 0.85, 0.05), '#175c38', [1.6, 0.55, -2.35]);
    M.poe('tinta', caixaR(4.4, 0.09, 1.05, 0.03), '#d8c39a', [1.6, 1.12, -2.35]);
    M.poe('aceso', caixa(4.1, 0.04, 0.02), forte(VERDE, 2.4), [1.6, 0.14, -1.9]);
    M.poe('ferro', caixaR(0.6, 0.42, 0.45, 0.05), ESC, [3.1, 1.38, -2.4]);
    M.em([0.6, 1.75, -2.3], [-0.12, 0.1, 0], 1, () => { M.poe('ferro', caixaR(0.72, 1.2, 0.08, 0.07, 4), '#101a15'); M.poe('ferro', caixaR(0.5, 0.05, 0.36, 0.02), ESC, [0, -0.6, 0]); });
    // Engradados na entrada.
    for (let i = 0; i < 9; i++) {
      const [dx, dy] = [[0, 0], [0.92, 0], [0, 0.46], [0.92, 0.46], [0.46, 0.92], [0, 0], [0.92, 0], [0.4, 0.46], [0, 0]][i];
      const b = i < 5 ? [-4.1, -1.7] : i < 8 ? [-4.15, -0.7] : [2.6, -0.9];
      const c = i % 3 === 0 ? '#c4352a' : i % 3 === 1 ? '#d8b030' : '#1f8a4c';
      M.em([b[0] + dx, 0.05 + dy, b[1]], [0, i === 8 ? 0.3 : 0, 0], 1, () => {
        for (const s of [-1, 1]) { M.poe('tinta', caixaR(0.86, 0.42, 0.04, 0.015), c, [0, 0.22, s * 0.3]); M.poe('tinta', caixaR(0.04, 0.42, 0.62, 0.015), c, [s * 0.42, 0.22, 0]); }
        M.poe('tinta', caixa(0.84, 0.04, 0.6), c, [0, 0.03, 0]);
        for (let j = 0; j < 8; j++) M.poe('tinta', garrafa, '#7a4316', [-0.3 + (j % 4) * 0.2, 0.05, -0.14 + Math.floor(j / 4) * 0.28]);
      });
    }
    for (const dx of [-3, 0, 3]) { M.poe('ferro', cilindro(0.012, 0.012, 0.8, 6), ESC, [dx, 3.8, -1.8]); M.poe('tinta', torno([[0.05, 0.26], [0.12, 0.2], [0.34, 0.02], [0.36, 0]], 24), '#1f7a45', [dx, 3.15, -1.8]); M.poe('aceso', esfera(0.1, 12, 8), forte('#ffe0a6', 6), [dx, 3.19, -1.8]); }

    /* a moto da entrega, já com a caixa verde */
    M.em([3.6, 0, 1.5], [0, -0.35, 0], 1, () => {
      for (const dx of [-0.62, 0.66]) { M.poe('fosco', rosca(0.27, 0.075, 10, 30), '#171c19', [dx, 0.34, 0]); M.poe('ferro', cilindro(0.17, 0.17, 0.07, 20), '#b8c4bd', [dx, 0.34, 0], [Math.PI / 2, 0, 0]); }
      M.poe('tinta', tubo([[0.66, 0.36, 0], [0.5, 0.8, 0], [0.4, 1.06, 0]], 0.045, 12, 8), '#b8c4bd');
      M.poe('tinta', caixaR(0.62, 0.3, 0.26, 0.1, 3), '#1f8a4c', [0.12, 0.78, 0], [0, 0, 0.12]);
      M.poe('fosco', caixaR(0.62, 0.1, 0.26, 0.05), '#171c19', [-0.38, 0.84, 0]);
      M.poe('ferro', caixaR(0.36, 0.32, 0.24, 0.05), '#6f7d76', [0.04, 0.45, 0]);
      M.poe('ferro', tubo([[0, 0.34, 0.14], [-0.4, 0.3, 0.17], [-0.95, 0.4, 0.17]], 0.045, 12, 8), '#c7d3cb');
      M.poe('ferro', caixa(0.05, 0.05, 0.62), ESC, [0.36, 1.1, 0]);
      M.poe('aceso', esfera(0.09, 12, 8), forte('#fff0cf', 4), [0.56, 0.92, 0]);
      M.poe('tinta', caixaR(0.56, 0.54, 0.54, 0.06), '#22a85a', [-0.72, 1.17, 0]);
      M.poe('fosco', caixaR(0.36, 0.05, 0.01, 0.005), '#eafff0', [-0.72, 1.26, 0.275]);
      M.poe('fosco', caixaR(0.24, 0.05, 0.01, 0.005), '#eafff0', [-0.78, 1.14, 0.275]);
    });
  });
  M.monta(grupo, MAT);
  nomeNaFachada(grupo, 'ZapBebidas', x, '#eafff0');
  if (telas.zapbebidas) {
    const site = monitor(telas.zapbebidas, 2.5, 1.55, 0.72);
    site.position.set(x + 4.66, 2.55, -2.9);
    site.rotation.y = -Math.PI / 2;
    grupo.add(site);
  }

  /* celular: conversa chegando */
  let chegou = 1;
  const conversa = placa(0.62, 1.08, 320, (c, l, a) => {
    c.fillStyle = '#0c2a1b'; c.fillRect(0, 0, l, a);
    c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, l, 42);
    c.fillStyle = '#eafff0'; c.beginPath(); c.arc(26, 21, 11, 0, 7); c.fill(); c.fillRect(46, 16, 70, 9);
    for (let i = 0; i < Math.min(chegou, 5); i++) {
      const meu = i % 2, w = 92 + ((i * 37) % 50), y = 56 + i * 56;
      c.fillStyle = meu ? '#2fbf6a' : '#e9f3ec';
      c.beginPath(); c.roundRect(meu ? l - w - 10 : 10, y, w, 44, 10); c.fill();
      c.fillStyle = meu ? '#063a1c' : '#4b6457';
      c.fillRect((meu ? l - w - 10 : 10) + 10, y + 12, w - 34, 7); c.fillRect((meu ? l - w - 10 : 10) + 10, y + 26, w - 54, 7);
    }
  }, 1.25);
  conversa.position.set(x + 0.606, 1.755, -2.252);
  conversa.rotation.set(-0.12, 0.1, 0);
  grupo.add(conversa);

  /* quadro de pedidos: três colunas, os cartões andam */
  const cartoes = [0, 0, 1, 1, 2].map((col, i) => ({ col, i }));
  const quadro = placa(2.05, 2.2, 230, (c, l, a) => {
    c.fillStyle = '#0c2a1b'; c.fillRect(0, 0, l, a);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    textos.quadro.forEach((t, k) => {
      const w = l / 3;
      c.fillStyle = '#123c28'; c.beginPath(); c.roundRect(k * w + 7, 10, w - 14, a - 20, 12); c.fill();
      c.fillStyle = '#d9ffe6'; c.font = `700 25px ${FONTE}`; c.fillText(t, k * w + w / 2, 40, w - 26);
      cartoes.filter((q2) => q2.col === k).forEach((q2, j) => {
        c.fillStyle = ['#f2c14e', '#5fc4dc', '#4ade80'][k];
        c.beginPath(); c.roundRect(k * w + 18, 68 + j * 76, w - 36, 62, 9); c.fill();
        c.fillStyle = '#0c2417'; c.font = `750 24px ${FONTE}`; c.fillText(`#${1042 + q2.i}`, k * w + w / 2, 68 + j * 76 + 32);
      });
    });
  }, 1.15);
  quadro.position.set(x - 4.66, 2.45, -2.9);
  quadro.rotation.y = Math.PI / 2;
  grupo.add(quadro);

  /* balões subindo do celular */
  const tBalao = placa(0.6, 0.42, 200, (c, l, a) => {
    c.clearRect(0, 0, l, a);
    c.fillStyle = '#4ade80'; c.beginPath(); c.roundRect(4, 4, l - 8, a - 24, 18); c.moveTo(26, a - 24); c.lineTo(26, a - 2); c.lineTo(50, a - 24); c.fill();
    c.fillStyle = '#052e16'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(l / 2 - 24 + i * 24, a / 2 - 10, 7, 0, 7); c.fill(); }
  }).material.map!;
  const baloes = Array.from({ length: 3 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tBalao, transparent: true, depthWrite: false }));
    grupo.add(s);
    return { s, f: i / 3 };
  });
  let relogio = 0;
  return {
    grupo, x,
    luzes: [
      { p: [x + 1.6, 3, -1.7], cor: '#ffdca6', forca: 22, alcance: 8 },
      { p: [x - 2.6, 2.8, -2.4], cor: '#ffe2b4', forca: 13, alcance: 7 },
      { p: [x + 3, 2.6, 2.2], cor: '#b9ffd0', forca: 9, alcance: 6 },
    ],
    anima({ dt, tempo }) {
      if ((relogio += dt) > 1.5) {
        relogio = 0;
        chegou = (chegou % 5) + 1;
        conversa.refaz();
        const c = cartoes[Math.floor(r() * cartoes.length)];
        c.col = (c.col + 1) % 3;
        if (c.col === 0) c.i += cartoes.length;
        quadro.refaz();
      }
      baloes.forEach(({ s, f }, i) => {
        const v = (tempo * 0.22 + f) % 1;
        s.position.set(x + 0.6 + Math.sin(v * 5 + i * 2) * 0.25, 2.45 + v * 1.35, -2.1 + v * 0.4);
        s.scale.set(0.5, 0.35, 1).multiplyScalar(suave(0, 0.15, v));
        s.material.opacity = 1 - suave(0.7, 1, v);
      });
    },
  };
}

export async function criaQuarteirao(k: Kit, renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera): Promise<Lugar[]> {
  const lista: Lugar[] = [await flowforge(k, renderer, camera)];
  for (const faz of [mlens, contaAberta, zapbebidas]) {
    await respira();
    lista.push(faz(k));
  }
  return lista;
}
