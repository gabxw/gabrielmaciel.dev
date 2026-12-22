// Celular em pé: a cena fica livre em cima e o texto, curto, num cartão preso embaixo.
// Cada ".parada" segura a tela por um trecho da rolagem e a seguinte começa por baixo dela,
// então os cartões trocam no mesmo lugar em vez de subirem por cima da cena.

/** Mesma condição do CSS em Cidade.astro. */
export const EM_PE = matchMedia('(max-aspect-ratio: 9/10)');
export const noPalco = () => EM_PE.matches && document.documentElement.classList.contains('imersivo');
/**
 * Rolagem em que a parada descansa, com câmera e cartão já assentados. São os mesmos pontos do
 * "::after" e do scroll-margin-top no CSS. A primeira chega rolando, então descansa logo no começo.
 */
export const descanso = (parada: HTMLElement) =>
  parada.getBoundingClientRect().top + scrollY + innerHeight * (parada === document.querySelector('.parada') ? 0.02 : 0.3);

export function ligaPalco() {
  const paradas = [...document.querySelectorAll<HTMLElement>('.parada')];
  const rodape = document.querySelector<HTMLElement>('.site-footer');
  let topos: number[] = [], fim = Infinity, atual: HTMLElement | null = null;

  const fecha = (cartao: HTMLElement) => {
    const b = cartao.querySelector<HTMLButtonElement>('[data-mais]');
    if (!b || !cartao.classList.contains('aberto')) return;
    cartao.classList.remove('aberto');
    cartao.scrollTop = 0;
    b.setAttribute('aria-expanded', 'false');
    b.firstElementChild!.textContent = b.dataset.mais!;
  };

  function olha() {
    let nova: HTMLElement | null = null;
    if (noPalco()) {
      const y = scrollY, h = innerHeight;
      // A primeira chega rolando, logo depois do topo; a última sai quando o rodapé sobe.
      let i = topos.findLastIndex((t, n) => t <= y + (n ? 1 : h * 0.2));
      if (i === paradas.length - 1 && y > fim + h * 0.22) i = -1;
      nova = paradas[i] ?? null;
    }
    if (nova === atual) return;
    if (atual) {
      atual.classList.remove('ativa');
      atual.querySelectorAll<HTMLElement>('.cartao').forEach(fecha);
    }
    atual = nova;
    document.documentElement.classList.toggle('em-parada', !!nova);
    if (nova) {
      nova.classList.add('ativa');
      nova.dispatchEvent(new CustomEvent('ativa'));
    }
  }
  function mede() {
    topos = paradas.map((p) => p.getBoundingClientRect().top + scrollY);
    fim = rodape ? rodape.getBoundingClientRect().top + scrollY - innerHeight : Infinity;
    olha();
  }
  mede();
  addEventListener('scroll', olha, { passive: true });
  addEventListener('resize', mede);
  EM_PE.addEventListener('change', mede);
  new ResizeObserver(mede).observe(document.body);

  // Teclado: o foco traz a parada dele para a tela.
  document.addEventListener('focusin', (e) => {
    if (!noPalco()) return;
    if ((e.target as HTMLElement).closest('.hero') && scrollY > innerHeight * 0.1) return scrollTo({ top: 0, behavior: 'instant' });
    const p = (e.target as HTMLElement).closest<HTMLElement>('.parada');
    if (!p || p === atual) return;
    // Quem navega por teclado precisa ver o foco já: a câmera vai direto, sem o voo.
    scrollTo({ top: descanso(p), behavior: 'instant' });
    dispatchEvent(new Event('palco:direto'));
  });

  document.querySelectorAll<HTMLButtonElement>('[data-mais]').forEach((b) => {
    const cartao = b.closest<HTMLElement>('.cartao')!;
    b.addEventListener('click', () => {
      if (cartao.classList.contains('aberto')) return fecha(cartao);
      cartao.classList.add('aberto');
      cartao.scrollTop = 0;
      b.setAttribute('aria-expanded', 'true');
      b.firstElementChild!.textContent = b.dataset.menos!;
    });
    cartao.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !cartao.classList.contains('aberto')) return;
      fecha(cartao);
      b.focus();
    });
  });
}
