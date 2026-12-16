(() => {
  'use strict';
  if ('IntersectionObserver' in window) {
    document.body.classList.add('pm-enhanced');
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      }
    }), {threshold:0.08});
    document.querySelectorAll('[data-pm-reveal]').forEach(section => reveal.observe(section));
    const links = [...document.querySelectorAll('.pm-index a')];
    const chapters = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => {
        if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }), {rootMargin:'-15% 0px -65% 0px'});
    document.querySelectorAll('.pm-chapter').forEach(chapter => chapters.observe(chapter));
  }
  const status = document.getElementById('pm-colour-status');
  document.querySelectorAll('[data-copy-colour]').forEach(button => {
    let timer;
    button.addEventListener('click', async () => {
      const hex = button.dataset.copyColour;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(hex);
        const label = button.querySelector('[data-copy-label]');
        clearTimeout(timer);
        label.textContent = 'Copied ✓';
        status.textContent = hex + ' copied to clipboard.';
        timer = setTimeout(() => { label.textContent = 'Copy HEX ↗'; }, 2200);
      } catch {
        status.textContent = 'Colour value: ' + hex;
      }
    });
  });
})();
