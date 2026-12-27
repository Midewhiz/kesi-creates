/* The tutorial has no video source until the visitor presses Play. */
(() => {
  const root=document.querySelector('[data-tutorial]');if(!root)return;
  const video=root.querySelector('[data-tutorial-video]');
  const button=root.querySelector('[data-tutorial-play]');
  const label=button.querySelector('[data-tutorial-play-label]');
  const quality=root.querySelector('[data-tutorial-quality]');
  const status=root.querySelector('[data-tutorial-status]');
  const download=root.querySelector('[data-tutorial-open]');
  let pendingSeek=null,starting=false;
  function syncChoice() {download.href=quality.selectedOptions[0].dataset.src;}
  function setSource() {
    const source=quality.selectedOptions[0].dataset.src;
    if(video.getAttribute('src')===source)return;
    pendingSeek=video.currentTime||0;
    video.src=source;video.controls=true;video.load();
  }
  async function play() {
    if(starting)return;starting=true;status.hidden=true;setSource();
    try {await video.play();button.hidden=true;video.focus({preventScroll:true});}
    catch(error) {button.hidden=false;if(error.name!=='AbortError'){status.textContent='The tutorial could not start. Try Play again, or use Open video.';status.hidden=false;}}
    finally {starting=false;}
  }
  button.addEventListener('click',play);
  video.addEventListener('loadedmetadata',()=>{if(pendingSeek!==null){video.currentTime=Math.min(pendingSeek,Math.max(0,video.duration-.1));pendingSeek=null;}});
  video.addEventListener('playing',()=>{button.hidden=true;status.hidden=true;});
  video.addEventListener('pause',()=>{button.hidden=false;label.textContent=video.ended?'Replay tutorial':'Resume tutorial';});
  video.addEventListener('ended',()=>{button.hidden=false;label.textContent='Replay tutorial';});
  video.addEventListener('error',()=>{starting=false;button.hidden=false;status.textContent='The tutorial could not load. Try again, or use Open video.';status.hidden=false;video.removeAttribute('src');});
  quality.addEventListener('change',()=>{
    syncChoice();if(!video.getAttribute('src'))return;
    const wasPlaying=!video.paused;setSource();if(wasPlaying)play();
  });
  // Leaving the section pauses playback. Returning does not restart downloads or playback.
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&!video.paused)video.pause();},{threshold:0}).observe(video);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
  syncChoice();
})();
