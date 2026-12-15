(() => {
  'use strict';
  const players = document.querySelectorAll('[data-motion-video]');
  players.forEach(video => {
    const stage = video.closest('[data-motion-stage]');
    const button = stage?.querySelector('[data-motion-play]');
    const status = stage?.parentElement.querySelector('[data-motion-status]');
    if (!stage || !button) return;
    const connection = navigator.connection;
    const small = window.matchMedia('(max-width:700px)').matches || connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
    const source = small ? video.dataset.mobileSrc : video.dataset.desktopSrc;
    const sound = stage.querySelector('[data-motion-sound]');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    // Start and load media only after the viewport observer admits this player.
    video.autoplay = false;
    video.preload = 'none';
    if (small && video.dataset.mobilePoster) video.poster = video.dataset.mobilePoster;
    video.controls = true;
    button.hidden = true;
    let starting = false;
    let inView = false;
    let attemptedAuto = false;
    let resumeWhenVisible = false;
    const canPlay = () => inView && !document.hidden;
    const playFilm = async (manual = false) => {
      if (!canPlay()) return;
      if (starting) {
        resumeWhenVisible = true;
        return;
      }
      starting = true;
      attemptedAuto = true;
      resumeWhenVisible = false;
      if (status) status.hidden = true;
      video.controls = true;
      button.hidden = true;
      if (!video.getAttribute('src')) video.src = source;
      try {
        await video.play();
        if (!canPlay()) {
          resumeWhenVisible = true;
          video.pause();
        } else if (manual) video.focus({preventScroll:true});
      } catch (error) {
        if (canPlay() && error.name !== 'AbortError') button.hidden = false;
        if (status && manual && canPlay() && error.name !== 'AbortError') {
          status.textContent = 'The video could not start. Try Play again, or use Open video below.';
          status.hidden = false;
        }
      } finally {
        starting = false;
        if (canPlay() && resumeWhenVisible) playFilm();
      }
    };
    button.addEventListener('click', () => {
      resumeWhenVisible = false;
      playFilm(true);
    });
    const syncPlayback = () => {
      if (!canPlay()) {
        if (!video.paused || starting) resumeWhenVisible = true;
        video.pause();
      } else if (!attemptedAuto || resumeWhenVisible) playFilm();
    };
    video.addEventListener('playing', () => {
      if (!canPlay()) {
        resumeWhenVisible = true;
        video.pause();
      } else button.hidden = true;
    });
    if (sound) {
      const updateSound = () => {
        const audible = !video.muted && video.volume > 0;
        sound.textContent = audible ? 'Sound off' : 'Sound on';
        sound.setAttribute('aria-pressed', String(audible));
        sound.setAttribute('aria-label', audible ? 'Mute video sound' : 'Turn on video sound');
      };
      sound.hidden = false;
      sound.addEventListener('click', () => {
        if (video.muted || video.volume === 0) {
          if (video.volume === 0) video.volume = 1;
          video.muted = false;
        } else video.muted = true;
      });
      video.addEventListener('volumechange', updateSound);
      updateSound();
    }
    video.addEventListener('error', () => {
      starting = false;
      button.hidden = false;
      if (status) {
        status.textContent = 'The video could not load. Try Play again, or use Open video below.';
        status.hidden = false;
      }
      video.removeAttribute('src');
      video.load();
    });
    const observeViewport = () => {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.15;
        syncPlayback();
      }, {threshold:[0,0.15]});
      observer.observe(video);
    } else {
      const updateVisibility = () => {
        const bounds = video.getBoundingClientRect();
        const width = Math.max(0,Math.min(bounds.right,innerWidth)-Math.max(bounds.left,0));
        const height = Math.max(0,Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0));
        inView = bounds.width > 0 && bounds.height > 0 && width*height/(bounds.width*bounds.height) >= 0.15;
        syncPlayback();
      };
      window.addEventListener('scroll',updateVisibility,{passive:true});
      window.addEventListener('resize',updateVisibility,{passive:true});
      updateVisibility();
    }
    };
    // Wait for fragment navigation and restored scroll positions before measuring.
    const beginObserving = () => requestAnimationFrame(observeViewport);
    if (document.readyState === 'complete') beginObserving();
    else window.addEventListener('pageshow',beginObserving,{once:true});
    document.addEventListener('visibilitychange',syncPlayback);
  });
})();
