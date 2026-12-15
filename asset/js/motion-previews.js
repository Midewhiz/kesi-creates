(() => {
  'use strict';
  const connection = navigator.connection;
  const small = window.matchMedia('(max-width:700px)').matches || connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
  document.querySelectorAll('[data-motion-preview]').forEach(video => {
    const card = video.closest('.works-item');
    if (!card) return;
    let inView = false;
    const visible = () => inView && !document.hidden && !card.hidden && card.getAttribute('aria-hidden') !== 'true' && card.getClientRects().length > 0;
    const syncPlayback = () => {
      if (!visible()) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) video.src = small ? video.dataset.mobileSrc : video.dataset.desktopSrc;
      video.play().catch(() => { /* Keep the static preview when autoplay is blocked. */ });
    };
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = false;
    video.addEventListener('playing', () => {
      if (visible()) video.classList.add('is-playing');
      else video.pause();
    });
    const observeViewport = () => {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.15;
        syncPlayback();
      }, {threshold:[0,0.15]});
      observer.observe(video);
    } else {
      const update = () => {
        const bounds = video.getBoundingClientRect();
        const width = Math.max(0,Math.min(bounds.right,innerWidth)-Math.max(bounds.left,0));
        const height = Math.max(0,Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0));
        inView = bounds.width > 0 && bounds.height > 0 && width*height/(bounds.width*bounds.height) >= 0.15;
        syncPlayback();
      };
      window.addEventListener('scroll', update, {passive:true});
      window.addEventListener('resize', update, {passive:true});
      update();
    }
    };
    const beginObserving = () => requestAnimationFrame(observeViewport);
    if (document.readyState === 'complete') beginObserving();
    else window.addEventListener('pageshow',beginObserving,{once:true});
    document.addEventListener('visibilitychange', syncPlayback);
    document.addEventListener('portfolio:visibilitychange', syncPlayback);
    document.querySelectorAll('[data-work-filter]').forEach(button => {
      button.addEventListener('click', () => requestAnimationFrame(syncPlayback));
    });
  });
})();
