(() => {
  'use strict';
  const viewer = document.querySelector('[data-brand-viewer]');
  if (!viewer) return;
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('[data-gallery-caption]');
  const closeButton = viewer.querySelector('button');
  let opener;
  let previousOverflow = '';

  document.querySelectorAll('[data-gallery-image]').forEach(button => {
    button.addEventListener('click', () => {
      const thumbnail = button.querySelector('img');
      const src = button.dataset.galleryImage || thumbnail?.currentSrc;
      if (!src) return;
      if (typeof viewer.showModal !== 'function') {
        window.open(src, '_blank', 'noopener');
        return;
      }
      image.src = src;
      image.alt = button.dataset.galleryAlt || thumbnail?.alt || '';
      caption.textContent = image.alt;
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
    if (event.key === 'Tab') {
      event.preventDefault();
      closeButton.focus();
    }
  });
  viewer.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    image.removeAttribute('src');
    opener?.focus({preventScroll:true});
  });
})();
