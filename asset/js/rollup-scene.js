import * as THREE from './vendor/three/three.module.min.js';

export async function createRollupPreview(root) {
  const stage=root.querySelector('[data-object-stage]');
  const status=root.querySelector('[data-object-status]');
  const hint=root.querySelector('[data-object-hint]');
  const toggle=root.querySelector('[data-object-toggle]');
  const output=root.querySelector('[data-object-zoom]');
  const variants=[...root.querySelectorAll('[data-banner-variant]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const canvas=renderer.domElement;
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Interactive Liners roll-up banner. Drag to rotate and inspect the printed front, white back, base and support pole.');
  canvas.setAttribute('aria-describedby','rollup-instructions');
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,1,.1,50);
  const model=new THREE.Group();model.rotation.order='YXZ';scene.add(model);
  scene.add(new THREE.HemisphereLight(0xffffff,0x8c99ad,1.8));
  const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(-3,6,7);scene.add(key);
  const rim=new THREE.DirectionalLight(0xe5edff,2);rim.position.set(4,3,-5);scene.add(rim);
  // Broad studio reflections make the metal cassette and support read as aluminium.
  const environmentCanvas=document.createElement('canvas');environmentCanvas.width=512;environmentCanvas.height=256;
  const environmentContext=environmentCanvas.getContext('2d');
  const environmentGradient=environmentContext.createLinearGradient(0,0,0,256);
  environmentGradient.addColorStop(0,'#e8edf5');environmentGradient.addColorStop(.45,'#8e9aaa');environmentGradient.addColorStop(.5,'#ffffff');environmentGradient.addColorStop(.6,'#59616b');environmentGradient.addColorStop(1,'#bdc4cd');
  environmentContext.fillStyle=environmentGradient;environmentContext.fillRect(0,0,512,256);
  environmentContext.fillStyle='#ffffff';environmentContext.fillRect(40,12,65,215);environmentContext.fillRect(320,35,100,170);
  const environmentTexture=new THREE.CanvasTexture(environmentCanvas);environmentTexture.colorSpace=THREE.SRGBColorSpace;
  environmentTexture.mapping=THREE.EquirectangularReflectionMapping;
  const pmrem=new THREE.PMREMGenerator(renderer);
  const environmentTarget=pmrem.fromEquirectangular(environmentTexture);
  scene.environment=environmentTarget.texture;pmrem.dispose();environmentTexture.dispose();
  const textureLoader=new THREE.TextureLoader(),textureCache=new Map(),loadedTextures=new Set();
  async function loadVariant(id) {
    const button=variants.find(button=>button.dataset.bannerVariant===id);
    if(!button)throw Error('Unknown banner variant');
    if(!textureCache.has(id))textureCache.set(id,textureLoader.loadAsync(button.dataset.texture).then(texture=>{
      texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());loadedTextures.add(texture);return texture;
    }).catch(error=>{textureCache.delete(id);throw error;}));
    return textureCache.get(id);
  }
  let initialTexture;
  try {initialTexture=await loadVariant('blue');} catch(error) {environmentTarget.dispose();renderer.dispose();throw error;}
  const aluminium=new THREE.MeshStandardMaterial({color:0xe1e5eb,metalness:.92,roughness:.23,envMapIntensity:1.2});
  const cap=new THREE.MeshStandardMaterial({color:0x42474f,metalness:.65,roughness:.33});
  const rubber=new THREE.MeshStandardMaterial({color:0x262a30,roughness:.85});
  const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,envMapIntensity:.15});
  const print=new THREE.MeshBasicMaterial({map:initialTexture,toneMapped:false});
  const width=2,height=4,panelY=.13;
  // A thin physical sheet has only one printed side. Its back and edges stay white.
  const panel=new THREE.Mesh(new THREE.BoxGeometry(width,height,.012),[white,white,white,white,print,white]);panel.position.y=panelY;model.add(panel);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(width+.035,.048,.055),aluminium);rail.position.set(0,panelY+height/2+.012,-.008);model.add(rail);
  for(const x of [-1.014,1.014]) {const end=new THREE.Mesh(new THREE.BoxGeometry(.024,.051,.059),cap);end.position.set(x,rail.position.y,-.008);model.add(end);}
  // Rounded aluminium cassette, extruded across the width of the banner.
  const section=new THREE.Shape();
  section.moveTo(-.22,-.085);section.lineTo(.22,-.085);section.quadraticCurveTo(.25,-.06,.23,.005);section.quadraticCurveTo(.16,.12,-.08,.105);section.quadraticCurveTo(-.24,.09,-.24,.01);section.quadraticCurveTo(-.25,-.05,-.22,-.085);
  const cassetteGeometry=new THREE.ExtrudeGeometry(section,{depth:width+.18,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.01,bevelThickness:.01,curveSegments:18});
  cassetteGeometry.translate(0,0,-(width+.18)/2);
  const cassette=new THREE.Mesh(cassetteGeometry,[cap,aluminium]);cassette.rotation.y=Math.PI/2;cassette.position.y=-1.99;model.add(cassette);
  const slot=new THREE.Mesh(new THREE.BoxGeometry(width+.03,.012,.018),rubber);slot.position.set(0,-1.879,0);model.add(slot);
  for(const x of [-.68,.68]) {
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.085,.036,.82),aluminium);foot.position.set(x,-2.094,-.025);model.add(foot);
    for(const z of [-.39,.34]) {const pad=new THREE.Mesh(new THREE.BoxGeometry(.09,.018,.07),rubber);pad.position.set(x,-2.118,z);model.add(pad);}
  }
  // A telescopic support sits behind the blank reverse of the banner.
  const poleBase=-1.88;
  for(const [radius,length,center] of [[.026,1.43,poleBase+.715],[.021,1.38,poleBase+2.06],[.016,1.3,poleBase+3.36]]) {
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,16),aluminium);pole.position.set(0,center,-.145);model.add(pole);
  }
  for(const y of [-.48,.88]) {const joint=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.065,16),cap);joint.position.set(0,y,-.145);model.add(joint);}
  const clip=new THREE.Mesh(new THREE.BoxGeometry(.08,.105,.16),cap);clip.position.set(0,2.116,-.08);model.add(clip);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=256;shadowCanvas.height=128;
  const shadowContext=shadowCanvas.getContext('2d');shadowContext.scale(1,.5);
  const shadowGradient=shadowContext.createRadialGradient(128,128,6,128,128,126);shadowGradient.addColorStop(0,'rgba(30,39,58,.3)');shadowGradient.addColorStop(.45,'rgba(30,39,58,.15)');shadowGradient.addColorStop(1,'rgba(30,39,58,0)');
  shadowContext.fillStyle=shadowGradient;shadowContext.fillRect(0,0,256,256);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);shadowTexture.colorSpace=THREE.SRGBColorSpace;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,2.3),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,toneMapped:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.14;scene.add(shadow);
  let targetYaw=-.35,targetPitch=-.03,targetZoom=1,zoom=1,baseDistance=9,frame=0,visible=true,disposed=false,active=true,variant='blue',selection=0;
  model.rotation.set(targetPitch,targetYaw,0);
  function requestRender() {if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
  function render() {
    frame=0;if(disposed||!visible||document.hidden)return;
    const ease=reduced.matches?1:.18;
    model.rotation.y+=(targetYaw-model.rotation.y)*ease;model.rotation.x+=(targetPitch-model.rotation.x)*ease;zoom+=(targetZoom-zoom)*ease;
    camera.position.set(0,.12,baseDistance/zoom);camera.lookAt(0,0,0);renderer.render(scene,camera);
    if(Math.abs(targetYaw-model.rotation.y)+Math.abs(targetPitch-model.rotation.x)+Math.abs(targetZoom-zoom)>.001)requestRender();
  }
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));baseDistance=Math.max(4.55/(2*tan),2.65/(2*tan*camera.aspect))*1.18;requestRender();
  }
  function updateState(announce=true) {
    const yaw=Math.atan2(Math.sin(targetYaw),Math.cos(targetYaw));
    const view=Math.abs(yaw)<.12?'front':Math.abs(yaw)>Math.PI-.12?'back':'orbit';root.dataset.view=view;root.dataset.variant=variant;
    root.querySelectorAll('[data-object-action="front"],[data-object-action="back"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.objectAction===view)));
    variants.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bannerVariant===variant)));
    output.value=`${Math.round(targetZoom*100)}%`;output.textContent=output.value;
    if(announce)status.textContent=view==='back'?'Blank white back · Rear support pole':`${variant[0].toUpperCase()+variant.slice(1)} banner · ${view==='front'?'Printed front':'360° view'}`;
    requestRender();
  }
  function setZoom(value) {targetZoom=THREE.MathUtils.clamp(value,.75,1.75);updateState(false);}
  function activate() {active=true;root.dataset.active='true';toggle.textContent='Done rotating';hint.textContent='Drag to rotate · Pinch or use + / − to zoom';}
  function toggleActive() {if(!active){activate();canvas.focus({preventScroll:true});return;}active=false;root.dataset.active='false';toggle.textContent='Resume rotating';hint.textContent='Preview paused · Scroll to keep exploring';}
  function action(name) {
    if(['front','back','reset'].includes(name)) {
      const yaw=name==='back'?Math.PI:name==='reset'?-.35:0;targetYaw+=Math.atan2(Math.sin(yaw-targetYaw),Math.cos(yaw-targetYaw));targetPitch=name==='reset'?-.03:0;if(name==='reset')targetZoom=1;
    }else if(name==='in')setZoom(targetZoom+.15);else if(name==='out')setZoom(targetZoom-.15);
    updateState();
  }
  async function selectVariant(id) {
    const token=++selection;status.textContent='Loading selected banner…';root.setAttribute('aria-busy','true');
    try {const texture=await loadVariant(id);if(disposed||token!==selection)return;print.map=texture;print.needsUpdate=true;variant=id;updateState();}
    catch(error) {if(token===selection)status.textContent='This banner could not load. Try again or view its original mockup below.';console.warn('Banner texture unavailable:',error);}
    finally {if(token===selection)root.removeAttribute('aria-busy');}
  }
  const pointers=new Map();let pinch=0;
  const distance=()=>{const p=[...pointers.values()];return p.length===2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;};
  canvas.addEventListener('pointerdown',event=>{if(!active||event.button>0)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});pinch=distance();root.dataset.dragging='true';});
  canvas.addEventListener('pointermove',event=>{
    const before=pointers.get(event.pointerId);if(!active||!before)return;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){const next=distance();if(pinch)setZoom(targetZoom*next/pinch);pinch=next;}
    else {targetYaw+=(event.clientX-before.x)*.009;targetPitch=THREE.MathUtils.clamp(targetPitch+(event.clientY-before.y)*.006,-.65,.65);updateState(false);}
  });
  const up=event=>{pointers.delete(event.pointerId);pinch=distance();root.dataset.dragging=String(pointers.size>0);updateState();};
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,up));
  canvas.addEventListener('keydown',event=>{
    if(event.key==='Escape'){if(active)toggleActive();event.preventDefault();return;}if(!active)return;
    const names={'+':'in','=':'in','-':'out',Home:'reset'};
    if(names[event.key])action(names[event.key]);else if(event.key==='ArrowLeft')targetYaw-=.22;else if(event.key==='ArrowRight')targetYaw+=.22;else if(event.key==='ArrowUp')targetPitch=Math.max(-.65,targetPitch-.15);else if(event.key==='ArrowDown')targetPitch=Math.min(.65,targetPitch+.15);else return;event.preventDefault();updateState();
  });
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();active=false;root.dataset.active='false';hint.textContent='3D preview paused';status.textContent='The 3D view was interrupted. Reload the page or use the original gallery below.';});
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
  const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)requestRender();},{rootMargin:'100px'});visibilityObserver.observe(stage);
  const visibilityChange=()=>{if(!document.hidden)requestRender();};document.addEventListener('visibilitychange',visibilityChange);
  stage.prepend(canvas);root.dataset.ready='true';activate();resize();updateState();
  window.addEventListener('pagehide',event=>{
    if(event.persisted)return;disposed=true;selection++;cancelAnimationFrame(frame);resizeObserver.disconnect();visibilityObserver.disconnect();document.removeEventListener('visibilitychange',visibilityChange);
    const geometries=new Set(),materials=new Set();scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>materials.add(material));});
    geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());loadedTextures.forEach(texture=>texture.dispose());shadowTexture.dispose();environmentTarget.dispose();renderer.dispose();
  },{once:true});
  return {activate,action,selectVariant,toggle:toggleActive,focus:()=>canvas.focus({preventScroll:true})};
}
