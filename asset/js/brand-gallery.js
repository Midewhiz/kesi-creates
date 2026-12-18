(() => {
  'use strict';
  const viewer = document.querySelector('[data-brand-viewer]');
  if (!viewer) return;
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('[data-gallery-caption]');
  const closeButton = viewer.querySelector('button');
  const buttons = [...document.querySelectorAll('[data-gallery-image]')];
  const navigation = viewer.hasAttribute('data-gallery-navigation');
  const previous = viewer.querySelector('[data-gallery-previous]');
  const next = viewer.querySelector('[data-gallery-next]');
  const position = viewer.querySelector('[data-gallery-position]');
  let activeIndex = 0;
  let touch = null;
  let opener;
  let previousOverflow = '';

  function render(index) {
    const button = buttons[index];
    const thumbnail = button.querySelector('img');
    image.src = button.dataset.galleryImage || thumbnail?.currentSrc;
    image.alt = button.dataset.galleryAlt || thumbnail?.alt || '';
    caption.textContent = image.alt;
    if (position) position.textContent = `${String(index + 1).padStart(2, '0')} / ${String(buttons.length).padStart(2, '0')}`;
    if (previous) previous.disabled = buttons.length < 2;
    if (next) next.disabled = buttons.length < 2;
  }

  function move(direction) {
    if (!navigation || buttons.length < 2) return;
    activeIndex = (activeIndex + direction + buttons.length) % buttons.length;
    render(activeIndex);
  }

  previous?.addEventListener('click', () => move(-1));
  next?.addEventListener('click', () => move(1));

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      const thumbnail = button.querySelector('img');
      const src = button.dataset.galleryImage || thumbnail?.currentSrc;
      if (!src) return;
      if (typeof viewer.showModal !== 'function') {
        window.open(src, '_blank', 'noopener');
        return;
      }
      activeIndex = index;
      render(activeIndex);
      opener = button;
      previousOverflow = document.body.style.overflow;
      viewer.showModal();
      document.body.style.overflow = 'hidden';
    });
  });

  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (navigation && !event.altKey && !event.ctrlKey && !event.metaKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (event.key === 'Tab') {
      const focusable = [...viewer.querySelectorAll('button:not([disabled])')].filter(button => button.getClientRects().length);
      const first = focusable[0] || closeButton;
      const last = focusable[focusable.length - 1] || closeButton;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  if (navigation) {
    image.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
    }, {passive: true});
    image.addEventListener('touchend', event => {
      if (!touch || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - touch.x;
      const dy = event.changedTouches[0].clientY - touch.y;
      touch = null;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1);
    }, {passive: true});
    image.addEventListener('touchcancel', () => { touch = null; }, {passive: true});
  }
  viewer.addEventListener('close', () => {
    touch = null;
    document.body.style.overflow = previousOverflow;
    image.removeAttribute('src');
    opener?.focus({preventScroll:true});
  });
})();
