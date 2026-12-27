/* Keep the 3D library and banner textures off the initial page load. */
(() => {
  const root=document.querySelector('[data-rollup-preview]');
  if(!root)return;
  const start=root.querySelector('[data-object-start]');
  const status=root.querySelector('[data-object-status]');
  let preview,loading;
  async function activate(action,variant) {
    try {
      if(!preview) {
        if(!loading) {
          start.disabled=true;start.textContent='Preparing your 3D view…';
          status.textContent='Loading banner preview';
          loading=import('./rollup-scene.js').then(module=>module.createRollupPreview(root));
        }
        preview=await loading;
      }
      preview.activate();
      if(variant)await preview.selectVariant(variant);
      else if(action)preview.action(action);
      else preview.focus();
    } catch(error) {
      start.disabled=false;start.textContent='Try 3D preview again ↗';
      status.textContent='3D could not load. The original banner gallery is available below.';
      loading=null;
      console.warn('Roll-up preview unavailable:',error);
    }
  }
  start.addEventListener('click',()=>activate());
  root.querySelectorAll('[data-object-action]').forEach(button=>button.addEventListener('click',()=>activate(button.dataset.objectAction)));
  root.querySelectorAll('[data-banner-variant]').forEach(button=>button.addEventListener('click',()=>activate(null,button.dataset.bannerVariant)));
  root.querySelector('[data-object-toggle]').addEventListener('click',()=>preview?.toggle());
})();
