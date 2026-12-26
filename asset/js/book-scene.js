import * as THREE from './vendor/three/three.module.min.js';

export async function createBookPreview(root) {
  const stage = root.querySelector('[data-book-stage]');
  const status = root.querySelector('[data-book-status]');
  const hint = root.querySelector('[data-book-hint]');
  const toggle = root.querySelector('[data-book-toggle]');
  const output = root.querySelector('[data-book-zoom]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Interactive Olasode spiral-bound jotter. Drag to rotate the book.');
  canvas.setAttribute('aria-describedby','book-instructions');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,.1,40);
  const book = new THREE.Group();
  book.rotation.order = 'YXZ';
  scene.add(book);
  scene.add(new THREE.HemisphereLight(0xffffff,0xb5a795,2.25));
  const key = new THREE.DirectionalLight(0xffffff,2.4);
  key.position.set(-3,6,7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff4d8,1.5);
  rim.position.set(4,2,-5);
  scene.add(rim);
  const loader = new THREE.TextureLoader();
  let textures;
  try {
    textures = await Promise.all([root.dataset.front,root.dataset.back].map(url => loader.loadAsync(url)));
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  textures.forEach(texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
  });
  const w=2.608,h=3.7,depth=.135,cover=.018;
  const paper = new THREE.MeshStandardMaterial({color:0xf5f1e5,roughness:.95});
  const edge = new THREE.MeshStandardMaterial({color:0xe7bd35,roughness:.8});
  // The two outward faces use the supplied artwork at its original aspect ratio.
  const front = new THREE.MeshBasicMaterial({map:textures[0]});
  const back = new THREE.MeshBasicMaterial({map:textures[1]});
  const inside = new THREE.MeshStandardMaterial({color:0xfff8e4,roughness:.9});
  const frontCover = new THREE.Mesh(new THREE.BoxGeometry(w,h,cover),[edge,edge,edge,edge,front,inside]);
  frontCover.position.z = (depth+cover)/2;
  const backCover = new THREE.Mesh(new THREE.BoxGeometry(w,h,cover),[edge,edge,edge,edge,inside,back]);
  backCover.position.z = -(depth+cover)/2;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(w-.055,h-.045,depth),paper);
  pages.position.x=.012;
  [frontCover,backCover,pages].forEach(mesh => {mesh.castShadow=true;mesh.receiveShadow=true;book.add(mesh);});
  // Fine horizontal layers across the page block are actual edge geometry.
  const edgeLines=[];
  for(let i=1;i<28;i++) {
    const z=-depth/2+i*depth/28;
    const x=w/2-.015,y=h/2-.0225;
    edgeLines.push(x,-y,z,x,y,z,-w/2+.04,y,z,x,y,z,-w/2+.04,-y,z,x,-y,z);
  }
  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(edgeLines,3));
  book.add(new THREE.LineSegments(edgeGeometry,new THREE.LineBasicMaterial({color:0x9b927c,transparent:true,opacity:.28})));
  // A continuous wire helix wraps around the left edge, like a real spiral jotter.
  class BindingCurve extends THREE.Curve {
    getPoint(t,target=new THREE.Vector3()) {
      const angle=t*Math.PI*2*29;
      return target.set(-w/2+.058+.132*Math.cos(angle),-h/2+.065+t*(h-.13),.137*Math.sin(angle));
    }
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new BindingCurve(),1160,.012,6,false),new THREE.MeshStandardMaterial({color:0x777b81,metalness:.85,roughness:.24}));
  wire.castShadow=true;
  book.add(wire);
  // Small punched holes underneath the binding add depth to the printed covers.
  const holeGeometry=new THREE.CircleGeometry(.022,12);
  const holeMaterial=new THREE.MeshBasicMaterial({color:0x393526});
  for(let i=0;i<29;i++) {
    const y=-h/2+.065+(i+.25)*(h-.13)/29;
    const a=new THREE.Mesh(holeGeometry,holeMaterial);
    a.position.set(-w/2+.12,y,depth/2+cover+.001);
    const b=a.clone();b.position.z=-a.position.z;b.rotation.y=Math.PI;
    book.add(a,b);
  }
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=256;shadowCanvas.height=128;
  const shadowContext=shadowCanvas.getContext('2d');
  shadowContext.scale(1,.5);
  const gradient=shadowContext.createRadialGradient(128,128,6,128,128,126);
  gradient.addColorStop(0,'rgba(49,40,28,.28)');
  gradient.addColorStop(.4,'rgba(49,40,28,.17)');
  gradient.addColorStop(1,'rgba(49,40,28,0)');
  shadowContext.fillStyle=gradient;shadowContext.fillRect(0,0,256,256);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace=THREE.SRGBColorSpace;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(4.4,2.4),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-2.03;
  scene.add(floor);
  let targetYaw=-.38,targetPitch=-.09,targetZoom=1,zoom=1,baseDistance=8,frame=0,visible=true,disposed=false;
  book.rotation.set(targetPitch,targetYaw,0);
  let active=true;
  function render() {
    frame=0;
    if(disposed||!visible||document.hidden) return;
    const ease=reducedMotion.matches?1:.18;
    book.rotation.y+=(targetYaw-book.rotation.y)*ease;
    book.rotation.x+=(targetPitch-book.rotation.x)*ease;
    zoom+=(targetZoom-zoom)*ease;
    camera.position.set(0,.04,baseDistance/zoom);
    camera.lookAt(0,-.02,0);
    renderer.render(scene,camera);
    if(Math.abs(targetYaw-book.rotation.y)+Math.abs(targetPitch-book.rotation.x)+Math.abs(targetZoom-zoom)>.001) requestRender();
  }
  function requestRender() { if(!frame&&!disposed&&visible&&!document.hidden) frame=requestAnimationFrame(render); }
  function resize() {
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height) return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    const halfFov=THREE.MathUtils.degToRad(camera.fov/2);
    baseDistance=Math.max(h/(2*Math.tan(halfFov)),(w+.3)/(2*Math.tan(halfFov)*camera.aspect))*1.32;
    requestRender();
  }
  function updateState(announce=true) {
    const yaw=Math.atan2(Math.sin(targetYaw),Math.cos(targetYaw));
    const view=Math.abs(yaw)<.12?'front':Math.abs(yaw)>Math.PI-.12?'back':'orbit';
    root.dataset.view=view;
    root.querySelectorAll('[data-book-action="front"],[data-book-action="back"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.bookAction===view)));
    output.value=`${Math.round(targetZoom*100)}%`;
    output.textContent=output.value;
    if(announce) status.textContent=view==='front'?'Front cover':view==='back'?'Back cover':'360° book view';
    requestRender();
  }
  function setZoom(value) { targetZoom=THREE.MathUtils.clamp(value,.72,1.6);updateState(false); }
  function activate() {
    active=true;root.dataset.active='true';toggle.textContent='Done rotating';
    hint.textContent='Drag to rotate · Pinch or use + / − to zoom';
  }
  function toggleActive() {
    if(!active) {activate();canvas.focus({preventScroll:true});return;}
    active=false;root.dataset.active='false';toggle.textContent='Resume rotating';
    hint.textContent='Preview paused · Scroll to keep exploring';
  }
  function action(name) {
    if(name==='front'||name==='back'||name==='reset') {
      const yaw=name==='back'?Math.PI:name==='reset'?-.38:0;
      targetYaw+=Math.atan2(Math.sin(yaw-targetYaw),Math.cos(yaw-targetYaw));
      targetPitch=name==='reset'?-.09:0;
      if(name==='reset') targetZoom=1;
    } else if(name==='in') {setZoom(targetZoom+.15);} else if(name==='out') {setZoom(targetZoom-.15);}
    updateState();
  }
  const pointers=new Map();
  let pinchDistance=0;
  const distance=()=>{const values=[...pointers.values()];return values.length===2?Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y):0;};
  function down(event) {
    if(!active||event.button>0) return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    pinchDistance=distance();root.dataset.dragging='true';
  }
  function move(event) {
    const previous=pointers.get(event.pointerId);
    if(!previous||!active) return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2) {
      const next=distance();if(pinchDistance) setZoom(targetZoom*next/pinchDistance);pinchDistance=next;
    } else {
      targetYaw+=(event.clientX-previous.x)*.009;
      targetPitch=THREE.MathUtils.clamp(targetPitch+(event.clientY-previous.y)*.007,-1.25,1.25);
      updateState(false);
    }
  }
  function up(event) {pointers.delete(event.pointerId);pinchDistance=distance();root.dataset.dragging=String(pointers.size>0);updateState();}
  function keydown(event) {
    if(event.key==='Escape') {if(active)toggleActive();event.preventDefault();return;}
    if(!active) return;
    const actions={'+':'in','=':'in','-':'out','Home':'reset'};
    if(actions[event.key]) action(actions[event.key]);
    else if(event.key==='ArrowLeft') targetYaw-=.22;
    else if(event.key==='ArrowRight') targetYaw+=.22;
    else if(event.key==='ArrowUp') targetPitch=Math.max(-1.25,targetPitch-.18);
    else if(event.key==='ArrowDown') targetPitch=Math.min(1.25,targetPitch+.18);
    else return;
    event.preventDefault();updateState();
  }
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('keydown',keydown);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();active=false;root.dataset.active='false';
    hint.textContent='3D preview paused';status.textContent='The 3D view was interrupted. Reload the page or use the artwork gallery below.';
  });
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
  const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)requestRender();},{rootMargin:'100px'});
  visibilityObserver.observe(stage);
  const visibilityChange=()=>{if(!document.hidden)requestRender();};
  document.addEventListener('visibilitychange',visibilityChange);
  stage.prepend(canvas);
  root.dataset.ready='true';activate();resize();updateState();
  window.addEventListener('pagehide',event=>{
    if(event.persisted) return;
    disposed=true;cancelAnimationFrame(frame);resizeObserver.disconnect();visibilityObserver.disconnect();
    document.removeEventListener('visibilitychange',visibilityChange);
    const geometries=new Set(),materials=new Set();
    scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>materials.add(material));});
    geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());textures.forEach(texture=>texture.dispose());shadowTexture.dispose();renderer.dispose();
  },{once:true});
  return {activate,toggle:toggleActive,action,focus:()=>canvas.focus({preventScroll:true})};
}
