(() => {
  'use strict';
  const explorer = document.querySelector('[data-screen-explorer]');
  if (!explorer) return;
  const image = explorer.querySelector('[data-screen-image]');
  const scroll = explorer.querySelector('[data-screen-scroll]');
  const title = explorer.querySelector('[data-screen-title]');
  const number = explorer.querySelector('[data-screen-number]');
  const expand = explorer.querySelector('[data-screen-expand]');
  const buttons = explorer.querySelectorAll('[data-screen-choice]');
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      image.srcset = button.dataset.srcset;
      image.src = button.dataset.src;
      image.width = Number(button.dataset.width);
      image.height = Number(button.dataset.height);
      image.alt = button.dataset.alt;
      title.textContent = button.dataset.title;
      number.textContent = button.dataset.number + ' / 05';
      expand.dataset.galleryImage = button.dataset.src;
      expand.dataset.galleryAlt = button.dataset.alt;
      expand.setAttribute('aria-label', 'Enlarge ' + button.dataset.title);
      scroll.setAttribute('aria-label', 'Scrollable ' + button.dataset.title + ' screen');
      scroll.scrollTop = 0;
    });
  });
})();
