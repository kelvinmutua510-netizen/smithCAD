// Renderer, lights and camera control shared by the 3D pages
let cap=null,renderer,scene,camera,sun,hemi;
function init3d(host,opts={}){
  if(!window.THREE){host.textContent='Three.js did not load. Connect to the internet once, then reload.';throw Error('no THREE')}
  renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  THREE.ColorManagement.legacyMode=false;
  host.prepend(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(45,1,.3,900);
  hemi=new THREE.HemisphereLight(0xcfe3ff,0x4a4038,.85);sun=new THREE.DirectionalLight(0xfff1dc,1.1);
  sun.position.set(30,55,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;
  Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:250});
  scene.add(hemi,sun,sun.target);scene.background=new THREE.Color(0xaec3d6);
  if(!opts.fixed){const fit=()=>{const w=host.clientWidth||1,h=host.clientHeight||1;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w<h?65:45;camera.updateProjectionMatrix()};
    new ResizeObserver(fit).observe(host);fit()}
}
function orbiter(el,o){ // drag to turn, wheel or pinch to zoom
  const t=new Map();
  el.addEventListener('pointerdown',e=>{t.set(e.pointerId,e);o.moved=0});
  el.addEventListener('pointermove',e=>{const p=t.get(e.pointerId);if(!p||o.off)return;const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY;o.moved+=Math.abs(dx)+Math.abs(dy);
    if(t.size===2){const q=[...t.values()].find(v=>v!==p);o.d*=Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)/(Math.hypot(e.clientX-q.clientX,e.clientY-q.clientY)||1)}
    else{o.a-=dx*.006;o.e=Math.min(1.55,Math.max(.05,o.e+dy*.005));o.user=true}
    o.d=Math.min(o.max||400,Math.max(o.min||3,o.d));t.set(e.pointerId,e)});
  for(const n of['pointerup','pointercancel','pointerleave'])el.addEventListener(n,e=>t.delete(e.pointerId));
  el.addEventListener('wheel',e=>{e.preventDefault();o.d=Math.min(o.max||400,Math.max(o.min||3,o.d*(e.deltaY>0?1.1:.9)))},{passive:false});
  return o;
}
function aim(o,x=0,y=0,z=0){const c=Math.cos(o.e)*o.d;camera.position.set(x+Math.sin(o.a)*c,y+Math.sin(o.e)*o.d,z+Math.cos(o.a)*c);camera.lookAt(x,y,z)}
