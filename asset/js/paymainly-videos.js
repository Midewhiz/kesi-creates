/* Assign media sources only after a visitor chooses to play a film. */
(() => {
  const videos=[...document.querySelectorAll('[data-film-video]')];
  document.querySelectorAll('[data-film-player]').forEach(root=>{
    const video=root.querySelector('[data-film-video]');
    const playButton=root.querySelector('[data-film-play]');
    const label=root.querySelector('[data-film-play-label]');
    const quality=root.querySelector('[data-film-quality]');
    const status=root.querySelector('[data-film-status]');
    const open=root.querySelector('[data-film-open]');
    let starting=false,pendingSeek=null;
    const selectedSource=()=>quality?.selectedOptions[0].dataset.src||video.dataset.src;
    function setSource(){
      const source=selectedSource();if(video.getAttribute('src')===source)return;
      pendingSeek=video.currentTime||0;video.src=source;video.controls=true;video.load();
    }
    async function play(){
      if(starting)return;starting=true;status.hidden=true;setSource();
      videos.forEach(other=>{if(other!==video)other.pause();});
      try{await video.play();playButton.hidden=true;video.focus({preventScroll:true});}
      catch(error){playButton.hidden=false;if(error.name!=='AbortError'){status.textContent='The video could not start. Try Play again or use Open video.';status.hidden=false;}}
      finally{starting=false;}
    }
    playButton.addEventListener('click',play);
    video.addEventListener('loadedmetadata',()=>{if(pendingSeek!==null){video.currentTime=Math.min(pendingSeek,Math.max(0,video.duration-.1));pendingSeek=null;}});
    video.addEventListener('playing',()=>{playButton.hidden=true;status.hidden=true;videos.forEach(other=>{if(other!==video)other.pause();});});
    video.addEventListener('pause',()=>{playButton.hidden=false;label.textContent=video.ended?'Replay video':'Resume video';});
    video.addEventListener('ended',()=>{playButton.hidden=false;label.textContent='Replay video';});
    video.addEventListener('error',()=>{starting=false;playButton.hidden=false;status.textContent='The video could not load. Try again or use Open video.';status.hidden=false;video.removeAttribute('src');});
    quality?.addEventListener('change',()=>{open.href=selectedSource();if(!video.getAttribute('src'))return;const wasPlaying=!video.paused;setSource();if(wasPlaying)play();});
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(entries[0].intersectionRatio<.15&&!video.paused)video.pause();},{threshold:[0,.15]}).observe(video);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)videos.forEach(video=>video.pause());});
})();
