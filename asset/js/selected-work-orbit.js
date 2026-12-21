(() => {
  'use strict';
  const board = document.querySelector('#works .studio-board');
  const scene = document.getElementById('worksWrap');
  const runway = document.querySelector('[data-work-runway]');
  const stage = document.querySelector('[data-work-stage]');
  if (!board || !scene || !runway || !stage) return;

  const cards = [...scene.querySelectorAll('.works-item')];
  const switcher = board.querySelector('.studio-view-switch');
  const viewButtons = [...board.querySelectorAll('[data-work-view]')];
  const previous = board.querySelector('[data-orbit-previous]');
  const next = board.querySelector('[data-orbit-next]');
  const counter = board.querySelector('[data-orbit-counter]');
  const instruction = board.querySelector('[data-orbit-instruction]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:767px)');
  let mode = reduced.matches || board.dataset.workDefault === 'grid' ? 'grid' : 'orbit';
  let items = [], enabled = false, frame = 0, measureFrame = 0;
  let position = 0, target = 0, active = -1, step = 400, top = 0, radius = 500;
  let touch = null;
  let gridMotion = null, gridFrame = 0;

  function clearGridMotion() {
    if (gridFrame) cancelAnimationFrame(gridFrame);
    gridFrame = 0;
    gridMotion?.revert();
    gridMotion = null;
  }

  function queueGridMotion() {
    gridFrame = requestAnimationFrame(() => {
      gridFrame = 0;
      if (enabled || reduced.matches || !window.gsap || !window.ScrollTrigger) return;
      // Reversible effectLeft motion, isolated from the 3D transforms.
      gridMotion = window.gsap.context(() => {
        window.gsap.set(items, {clearProps: 'transform,opacity'});
        items.forEach(card => window.gsap.fromTo(card, {x: -80, opacity: 0}, {
          x: 0,
          opacity: 1,
          duration: .9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            scrub: 3,
            start: '30px bottom',
            end: 'bottom bottom',
            once: false,
          },
        }));
      }, scene);
      window.ScrollTrigger.refresh();
    });
  }

  function announceVisibility() {
    document.dispatchEvent(new CustomEvent('portfolio:visibilitychange'));
  }

  function clearCard(card) {
    ['transform', 'opacity', 'visibility', 'z-index'].forEach(property => card.style.removeProperty(property));
    card.removeAttribute('aria-hidden');
    card.inert = false;
  }

  function render() {
    if (!enabled) return;
    items.forEach((card, index) => {
      const distance = index - position;
      const angle = distance * 64;
      const onStage = Math.abs(angle) < 103;
      const radians = angle * Math.PI / 180;
      const x = Math.sin(radians) * radius;
      const z = (Math.cos(radians) - 1) * radius;
      const y = Math.sin(radians) * 17;
      const tilt = -4 + Math.sin(radians) * 2;
      card.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg) rotateZ(${tilt.toFixed(2)}deg)`;
      card.style.opacity = onStage ? String(Math.min(1, (103 - Math.abs(angle)) / 18)) : '0';
      card.style.visibility = onStage ? 'visible' : 'hidden';
      card.style.zIndex = String(100 - Math.round(Math.abs(angle)));
    });
    const nearest = Math.max(0, Math.min(items.length - 1, Math.round(position)));
    if (nearest !== active) {
      const focusedCard = document.activeElement?.closest('.works-item');
      active = nearest;
      items.forEach((card, index) => {
        card.inert = index !== active;
        card.setAttribute('aria-hidden', index === active ? 'false' : 'true');
      });
      if (focusedCard && focusedCard !== items[active]) stage.focus({preventScroll: true});
      counter.textContent = `${String(active + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
      previous.disabled = active === 0;
      next.disabled = active === items.length - 1;
      announceVisibility();
    }
    stage.style.setProperty('--orbit-progress', String((position + 1) / items.length));
  }

  function tick() {
    frame = 0;
    if (!enabled) return;
    const difference = target - position;
    position = Math.abs(difference) < .001 ? target : position + difference * .18;
    render();
    if (position !== target) frame = requestAnimationFrame(tick);
  }

  function requestTick() {
    if (!frame && enabled) frame = requestAnimationFrame(tick);
  }

  function readScroll() {
    if (!enabled || compact.matches) return;
    target = Math.max(0, Math.min(items.length - 1, (scrollY - top + 24) / step));
    if (scrollY + innerHeight >= top - 100 && scrollY <= top + runway.offsetHeight + 100) requestTick();
  }

  function measure() {
    measureFrame = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearGridMotion();
    cards.forEach(clearCard);
    items = cards.filter(card => !card.hidden);
    enabled = mode === 'orbit' && !reduced.matches && items.length > 0;
    board.classList.toggle('is-orbit', enabled);
    document.body.classList.toggle('has-work-orbit', enabled);
    stage.tabIndex = enabled ? 0 : -1;
    viewButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.workView === mode));
      button.disabled = button.dataset.workView === 'orbit' && reduced.matches;
    });
    if (!enabled) {
      runway.style.removeProperty('height');
      stage.style.removeProperty('--orbit-height');
      active = -1;
      announceVisibility();
      window.ScrollTrigger?.refresh();
      queueGridMotion();
      return;
    }
    const height = compact.matches ? Math.max(440, Math.min(590, innerHeight - 120)) : Math.max(540, Math.min(740, innerHeight - 100));
    step = Math.max(340, Math.round(innerHeight * .42));
    stage.style.setProperty('--orbit-height', `${height}px`);
    runway.style.height = `${height + (compact.matches ? 0 : (items.length - 1) * step)}px`;
    top = runway.getBoundingClientRect().top + scrollY;
    radius = scene.clientWidth * (compact.matches ? .89 : .84);
    position = target = 0;
    active = -1;
    instruction.innerHTML = compact.matches ? '<span>↔</span> Swipe to explore' : '<span>↓</span> Scroll to explore';
    render();
    readScroll();
    window.ScrollTrigger?.refresh();
    requestTick();
  }

  function queueMeasure() {
    if (!measureFrame) measureFrame = requestAnimationFrame(measure);
  }

  function goTo(index) {
    if (!enabled) return;
    const destination = Math.max(0, Math.min(items.length - 1, index));
    if (compact.matches) {
      target = destination;
      requestTick();
    } else {
      window.scrollTo({top: top - 24 + destination * step, behavior: 'smooth'});
    }
  }

  viewButtons.forEach(button => button.addEventListener('click', () => {
    if (mode === button.dataset.workView) return;
    const wasDeep = runway.getBoundingClientRect().top < -40;
    mode = button.dataset.workView;
    measure();
    if (wasDeep) switcher.scrollIntoView({behavior: 'instant', block: 'start'});
  }));
  board.querySelectorAll('[data-work-filter]').forEach(button => button.addEventListener('click', () => {
    target = position = 0;
    queueMeasure();
  }));
  previous.addEventListener('click', () => goTo(Math.round(target) - 1));
  next.addEventListener('click', () => goTo(Math.round(target) + 1));
  stage.addEventListener('keydown', event => {
    if (!enabled || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(Math.round(target) + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  stage.addEventListener('touchstart', event => {
    if (!enabled || !compact.matches || event.touches.length !== 1) return;
    touch = {x:event.touches[0].clientX, y:event.touches[0].clientY};
  }, {passive:true});
  stage.addEventListener('touchend', event => {
    if (!touch || !enabled || !compact.matches) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.x, dy = end.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) goTo(Math.round(target) + (dx < 0 ? 1 : -1));
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
  new MutationObserver(queueMeasure).observe(scene, {subtree:true, attributes:true, attributeFilter:['hidden']});
  window.addEventListener('scroll', readScroll, {passive:true});
  window.addEventListener('resize', queueMeasure, {passive:true});
  window.addEventListener('load', queueMeasure, {once:true});
  document.fonts?.ready.then(queueMeasure);
  reduced.addEventListener('change', () => { if (reduced.matches) mode = 'grid'; queueMeasure(); });
  switcher.classList.add('is-ready');
  measure();
})();
