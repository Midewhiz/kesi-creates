(() => {
  'use strict';
  document.querySelectorAll('[data-campaign-carousel]').forEach(root => {
    const viewport = root.querySelector('[data-campaign-viewport]');
    const slides = [...root.querySelectorAll('[data-campaign-slide]')];
    const choices = [...root.querySelectorAll('[data-campaign-choice]')];
    const previous = root.querySelector('[data-campaign-previous]');
    const next = root.querySelector('[data-campaign-next]');
    const position = root.querySelector('[data-campaign-position]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0, frame = 0;
    const update = () => {
      frame = 0;
      index = Math.max(0, Math.min(slides.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      position.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      choices.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    };
    const go = target => {
      const behavior = reduced.matches ? 'instant' : 'smooth';
      viewport.scrollTo({left: Math.max(0, Math.min(slides.length - 1, target)) * viewport.clientWidth, behavior});
      const bounds = root.getBoundingClientRect();
      const style = getComputedStyle(root);
      const topGap = parseFloat(style.scrollMarginTop) || 24;
      const bottomGap = parseFloat(style.scrollMarginBottom) || 24;
      if (bounds.top < topGap || bounds.bottom > innerHeight - bottomGap) {
        window.scrollBy({top: bounds.top - topGap, behavior});
      }
    };
    previous.addEventListener('click', () => go(index - 1));
    next.addEventListener('click', () => go(index + 1));
    choices.forEach((button, i) => button.addEventListener('click', () => go(i)));
    viewport.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, {passive: true});
    root.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault(); go(index + (event.key === 'ArrowRight' ? 1 : -1));
    });
    window.addEventListener('resize', () => viewport.scrollTo({left: index * viewport.clientWidth, behavior: 'instant'}));
    update();
  });
})();
