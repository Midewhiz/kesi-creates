(() => {
  'use strict';
  const hero = document.querySelector('[data-hero-video]');
  const videoToggle = document.querySelector('[data-video-toggle]');
  const videoSound = document.querySelector('[data-video-sound]');
  const videoStatus = document.querySelector('[data-video-status]');
  if (hero && videoToggle) {
    const connection = navigator.connection;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const heroFrame = hero.closest('.sp-hero-video');
    let scaleFrame = 0;
    let scaleStart = 0;
    let scaleDistance = 1;
    let previousScale = '';
    const updateHeroScale = () => {
      scaleFrame = 0;
      const progress = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, (window.scrollY - scaleStart) / scaleDistance));
      const eased = progress * progress * (3 - 2 * progress);
      const scale = (1 - eased * 0.14).toFixed(4);
      if (scale !== previousScale) {
        heroFrame.style.setProperty('--sp-video-scale', scale);
        previousScale = scale;
      }
    };
    const scheduleHeroScale = () => {
      if (!scaleFrame) scaleFrame = window.requestAnimationFrame(updateHeroScale);
    };
    const measureHeroScale = () => {
      const bounds = heroFrame.getBoundingClientRect();
      scaleStart = bounds.top + window.scrollY;
      scaleDistance = Math.max(1, Math.min(bounds.height * 0.8, window.innerHeight * 0.75));
      scheduleHeroScale();
    };
    window.addEventListener('scroll', scheduleHeroScale, { passive: true });
    window.addEventListener('resize', measureHeroScale, { passive: true });
    measureHeroScale();
    const useSmallVideo = window.matchMedia('(max-width: 700px)').matches || connection?.effectiveType === '3g';
    const autoAllowed = !reducedMotion.matches && !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType);
    let autoPaused = false;
    let inView = false;
    let attemptedAuto = false;
    let pendingPlay = false;
    hero.muted = true;
    hero.controls = false;
    videoToggle.hidden = false;

    const updateVideoButton = () => {
      const playing = !hero.paused;
      hero.closest('.sp-hero-video').classList.toggle('is-playing', playing);
      videoToggle.textContent = playing ? 'Pause video' : 'Play video';
      videoToggle.setAttribute('aria-label', playing ? 'Pause hero video' : 'Play hero video');
    };
    const playVideo = async () => {
      if (pendingPlay || !inView || document.hidden) return;
      pendingPlay = true;
      if (videoStatus) videoStatus.hidden = true;
      if (!hero.getAttribute('src')) {
        hero.src = useSmallVideo ? hero.dataset.mobileSrc : hero.dataset.desktopSrc;
      }
      try {
        await hero.play();
      } catch {
        // Autoplay can be blocked; the poster and manual play control remain.
        updateVideoButton();
      } finally {
        pendingPlay = false;
      }
    };
    videoToggle.addEventListener('click', () => {
      autoPaused = false;
      if (hero.paused) playVideo();
      else hero.pause();
    });
    if (videoSound) {
      videoSound.hidden = false;
      const updateSoundButton = () => {
        videoSound.textContent = hero.muted ? 'Sound on' : 'Sound off';
        videoSound.setAttribute('aria-label', hero.muted ? 'Turn on video sound' : 'Turn off video sound');
      };
      videoSound.addEventListener('click', () => { hero.muted = !hero.muted; });
      hero.addEventListener('volumechange', updateSoundButton);
      updateSoundButton();
    }
    hero.addEventListener('play', updateVideoButton);
    hero.addEventListener('pause', updateVideoButton);
    hero.addEventListener('error', () => {
      updateVideoButton();
      if (videoStatus) {
        videoStatus.textContent = 'The video could not load. Tap Play video to try again.';
        videoStatus.hidden = false;
      }
      hero.removeAttribute('src');
      hero.load();
    });
    const pauseOutsideView = () => {
      if (!hero.paused) {
        autoPaused = true;
        hero.pause();
      }
    };
    hero.addEventListener('playing', () => {
      if (!inView || document.hidden) pauseOutsideView();
    });
    const updateViewportPlayback = () => {
      if (inView && document.visibilityState === 'visible') {
        if ((!attemptedAuto && autoAllowed) || autoPaused) {
          attemptedAuto = true;
          autoPaused = false;
          playVideo();
        }
      } else pauseOutsideView();
    };
    const observeViewport = () => {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.15;
        updateViewportPlayback();
      }, { threshold: [0,0.15] });
      observer.observe(hero);
    } else {
      const updateVisibility = () => {
        const bounds = hero.getBoundingClientRect();
        const width = Math.max(0,Math.min(bounds.right,innerWidth)-Math.max(bounds.left,0));
        const height = Math.max(0,Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0));
        inView = bounds.width > 0 && bounds.height > 0 && width*height/(bounds.width*bounds.height) >= 0.15;
        updateViewportPlayback();
      };
      window.addEventListener('scroll',updateVisibility,{passive:true});
      window.addEventListener('resize',updateVisibility,{passive:true});
      updateVisibility();
    }
    };
    const beginObserving = () => requestAnimationFrame(observeViewport);
    if (document.readyState === 'complete') beginObserving();
    else window.addEventListener('pageshow',beginObserving,{once:true});
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseOutsideView();
      else if (inView && autoPaused) {
        autoPaused = false;
        playVideo();
      }
    });
    reducedMotion.addEventListener('change', () => {
      scheduleHeroScale();
      if (reducedMotion.matches) {
        hero.pause();
        autoPaused = false;
        attemptedAuto = true;
      }
    });
    updateVideoButton();
  }
  const stage = document.querySelector('[data-symbol-stage]');
  const labels = {
    green: 'Sprinnng symbol in lime on deep green',
    lime: 'Sprinnng symbol in deep green on lime',
    white: 'Sprinnng symbol in deep green on white'
  };
  const toneButtons = document.querySelectorAll('.sp-tones [data-tone]');
  toneButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (!stage) return;
      stage.dataset.tone = button.dataset.tone;
      stage.setAttribute('aria-label', labels[button.dataset.tone]);
      toneButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    });
  });

  const viewer = document.querySelector('.sp-viewer');
  const viewerImage = document.getElementById('viewer-image');
  const caption = document.getElementById('viewer-caption');
  if (!viewer || !viewerImage || !caption) return;
  let previousOverflow = '';
  let opener;
  document.querySelectorAll('[data-expand]').forEach(button => {
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      if (!image) return;
      const fullImage = button.dataset.fullImage || image.currentSrc || image.src;
      if (typeof viewer.showModal !== 'function') {
        window.open(fullImage, '_blank', 'noopener');
        return;
      }
      viewerImage.src = fullImage;
      viewerImage.alt = image.alt;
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
    // The close button is the viewer's only interactive control.
    if (event.key === 'Tab') {
      event.preventDefault();
      viewer.querySelector('button').focus();
    }
  });
  viewer.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    viewerImage.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });
})();
