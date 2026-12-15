(() => {
  'use strict';
  if (document.querySelector('.brand-actions')) return;
  const videoIntro = document.querySelector('.sp-hero-video') || document.querySelector('main .lr-hero video')?.closest('section');
  const project = location.pathname.split('/').pop() || 'project';
  const projectName = document.querySelector('h1')?.textContent.replace(/\s+/g, ' ').replace(/\.$/, '').trim() || document.title;
  const projectUrl = location.href.split('#')[0];
  const icons = {
    hire: '<path d="M3 5h18v14H3z"/><path d="m3 6 9 7 9-7"/>',
    tools: '<path d="m16 3 5 5-11 11-7 2 2-7L16 3Z"/><path d="m13 6 5 5M5 14l5 5"/>',
    save: '<path d="M5 4h14v17l-7-4-7 4V4Z"/>',
    share: '<path d="M12 16V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',
    appreciate: '<path d="M7 10v11H3V10h4Zm0 10h11a2 2 0 0 0 2-1.6l1-6A2 2 0 0 0 19 10h-6l1-5a2 2 0 0 0-4-1l-3 6"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const action = (name, label, aria) => `<button class="brand-action brand-action--${name}" type="button" data-brand-action="${name}" aria-label="${aria}"${['save','appreciate'].includes(name) ? ' aria-pressed="false"' : ''}><span class="brand-action__icon">${icon(name)}</span><span data-action-label>${label}</span></button>`;
  const rail = document.createElement('aside');
  rail.className = 'brand-actions';
  rail.setAttribute('aria-label', 'Project actions');
  rail.setAttribute('aria-hidden', 'true');
  rail.inert = true;
  rail.innerHTML = `<a class="brand-action" href="https://www.instagram.com/real_kesi/" target="_blank" rel="noopener noreferrer" aria-label="Follow KESI on Instagram"><span class="brand-action__icon brand-action__icon--profile"><img src="asset/images/logo/logo-1.svg" width="22" height="26" alt=""><span class="brand-action__plus" aria-hidden="true">+</span></span><span>Follow</span></a>
    <a class="brand-action" href="mailto:ookesipe@gmail.com" aria-label="Hire KESI for a project"><span class="brand-action__icon">${icon('hire')}</span><span>Hire</span></a>
    ${action('tools', 'Tools', 'View KESI design toolkit')}
    ${action('save', 'Save', 'Save this project')}
    ${action('share', 'Share', 'Share this project')}
    ${action('appreciate', 'Appreciate', 'Appreciate this project')}`;
  document.body.append(rail);

  const toast = document.createElement('div');
  toast.className = 'brand-actions-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.append(toast);
  let toastTimer;
  const notify = message => {
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3500);
  };

  const dialog = document.createElement('dialog');
  dialog.className = 'brand-actions-dialog';
  dialog.setAttribute('aria-labelledby', 'brand-actions-title');
  dialog.innerHTML = `<div class="brand-actions-dialog__head"><h2 id="brand-actions-title"></h2><form method="dialog"><button class="brand-actions-dialog__close" aria-label="Close project action" type="submit">×</button></form></div>
    <ul class="brand-tools" hidden>
      <li><img src="asset/images/section/illustrator.png" width="40" height="40" alt=""><div><strong>Adobe Illustrator</strong><span>Vector &amp; identity design</span></div></li>
      <li><img src="asset/images/section/photoshop.png" width="40" height="40" alt=""><div><strong>Adobe Photoshop</strong><span>Image &amp; mockup production</span></div></li>
      <li><img src="asset/images/section/figma.png" width="40" height="40" alt=""><div><strong>Figma</strong><span>Digital design &amp; layouts</span></div></li>
    </ul>
    <div class="brand-share" hidden><label for="brand-share-url">Project link</label><input id="brand-share-url" type="url" readonly><button type="button" data-copy-project>Copy link</button></div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const tools = dialog.querySelector('.brand-tools');
  const sharePanel = dialog.querySelector('.brand-share');
  const linkInput = dialog.querySelector('input');
  linkInput.value = projectUrl;
  let opener;
  let previousOverflow;
  const openDialog = (kind, button) => {
    if (typeof dialog.showModal !== 'function') {
      if (kind === 'share') window.prompt('Copy this project link', projectUrl);
      else notify('My toolkit: Adobe Illustrator, Adobe Photoshop and Figma.');
      return;
    }
    title.textContent = kind === 'tools' ? 'My design toolkit' : 'Share this project';
    tools.hidden = kind !== 'tools';
    sharePanel.hidden = kind !== 'share';
    opener = button;
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  };
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    opener?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll('button,input')].filter(el => el.getClientRects().length);
    const first = items[0], last = items[items.length - 1];
    if (items.length === 1 || (event.shiftKey && document.activeElement === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  const copyProject = async () => {
    if (!navigator.clipboard?.writeText) return false;
    try { await navigator.clipboard.writeText(projectUrl); return true; }
    catch { return false; }
  };
  dialog.querySelector('[data-copy-project]').addEventListener('click', async () => {
    if (await copyProject()) {
      dialog.close();
      notify('Project link copied');
    } else {
      linkInput.focus();
      linkInput.select();
      notify('Select and copy the project link');
    }
  });

  const stored = name => {
    try { return localStorage.getItem(`kesi:project:${project}:${name}`) === 'true'; }
    catch { return false; }
  };
  const persist = (name, value) => {
    try { localStorage.setItem(`kesi:project:${project}:${name}`, String(value)); return true; }
    catch { return false; }
  };
  const toggleState = (button, name, value) => {
    button.setAttribute('aria-pressed', String(value));
    button.querySelector('[data-action-label]').textContent = name === 'save' ? (value ? 'Saved' : 'Save') : (value ? 'Thanks!' : 'Appreciate');
    button.setAttribute('aria-label', name === 'save' ? (value ? 'Remove saved project' : 'Save this project') : (value ? 'Remove appreciation' : 'Appreciate this project'));
  };
  for (const name of ['save','appreciate']) toggleState(rail.querySelector(`[data-brand-action="${name}"]`), name, stored(name));
  rail.addEventListener('click', async event => {
    const button = event.target.closest('[data-brand-action]');
    if (!button) return;
    const name = button.dataset.brandAction;
    if (name === 'tools') openDialog('tools', button);
    else if (name === 'share') {
      if (navigator.share) {
        try { await navigator.share({ title: `${projectName} — KESI`, url: projectUrl }); return; }
        catch (error) { if (error.name === 'AbortError') return; }
      }
      if (await copyProject()) notify('Project link copied');
      else openDialog('share', button);
    } else {
      const value = button.getAttribute('aria-pressed') !== 'true';
      toggleState(button, name, value);
      const saved = persist(name, value);
      if (name === 'save') notify(value ? (saved ? 'Project saved in this browser' : 'Project saved for this visit') : 'Project removed from saved items');
      else notify(value ? 'Thanks for appreciating this project' : 'Appreciation removed');
    }
  });

  let frame = 0;
  let isVisible = false;
  const updateVisibility = () => {
    frame = 0;
    const reveal = videoIntro ? videoIntro.getBoundingClientRect().bottom <= -12 : scrollY >= Math.min(320, innerHeight * 0.35);
    if (reveal === isVisible) return;
    isVisible = reveal;
    if (!reveal && rail.contains(document.activeElement)) document.activeElement.blur();
    rail.inert = !reveal;
    rail.setAttribute('aria-hidden', String(!reveal));
    rail.classList.toggle('is-visible', reveal);
  };
  const scheduleVisibility = () => { if (!frame) frame = requestAnimationFrame(updateVisibility); };
  window.addEventListener('scroll', scheduleVisibility, { passive: true });
  window.addEventListener('resize', scheduleVisibility, { passive: true });
  window.addEventListener('pageshow', scheduleVisibility);
  updateVisibility();
})();
