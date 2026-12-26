/* Load the 3D renderer only when a visitor asks to inspect the print. */
(() => {
  const root = document.querySelector('[data-book-preview]');
  if (!root) return;
  const start = root.querySelector('[data-book-start]');
  const status = root.querySelector('[data-book-status]');
  let preview, loading;
  async function activate(action) {
    try {
      if (!preview) {
        if (!loading) {
          start.disabled = true;
          start.textContent = 'Preparing your 3D view…';
          status.textContent = 'Loading book preview';
          loading = import('./book-scene.js').then(module => module.createBookPreview(root));
        }
        preview = await loading;
      }
      preview.activate();
      if (action) preview.action(action);
      else preview.focus();
    } catch (error) {
      root.dataset.ready = 'false';
      root.dataset.active = 'false';
      start.disabled = false;
      start.textContent = 'Try 3D preview again ↗';
      status.textContent = '3D could not load. You can still explore every artwork in the gallery below.';
      loading = null;
      console.warn('Book preview unavailable:', error);
    }
  }
  start.addEventListener('click', () => activate());
  root.querySelectorAll('[data-book-action]').forEach(button => {
    button.addEventListener('click', () => activate(button.dataset.bookAction));
  });
  root.querySelector('[data-book-toggle]').addEventListener('click', () => preview?.toggle());
})();
