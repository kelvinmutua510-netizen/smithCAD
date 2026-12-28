// A guided replay of how the character is made
init3d($('stage'));scene.background=new THREE.Color(0x1c3550);
const floor=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.1,48),new THREE.MeshStandardMaterial({color:0x26486b,roughness:.35,metalness:.3}));floor.position.y=-.06;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(8,32,0x7fe0ff,0x35607f);scene.add(grid);
const who=makeChar('architect');scene.add(who.root);
const views=[makeChar('architect'),makeChar('architect')];views.forEach((c,i)=>{c.root.position.z=i?-1.1:1.1;scene.add(c.root)});
const meshes=[];who.root.updateMatrixWorld(true);who.root.traverse(o=>o.isMesh&&meshes.push({m:o,mat:o.material,scale:o.scale.clone()}));
const clay=new THREE.MeshStandardMaterial({color:0xb9b4ae,roughness:.9}),wire=new THREE.MeshBasicMaterial({color:0x7fe0ff,wireframe:true}),blockMat=new THREE.MeshStandardMaterial({color:0x9aa7b4,flatShading:true});
const low=new THREE.BoxGeometry(2,2,2);
const bones=new THREE.Group();who.root.add(bones);
const STEPS=[['Sketch','Front, side and back views are drawn as guide lines, so every part has the right size.'],
 ['Blocks','Head, body, arms and legs start as simple blocks. Only proportions matter here.'],
 ['Smooth body','The blocks are rounded into soft shapes, shown in plain grey clay.'],
 ['Face, hair and clothes','Big eyes, brows, nose, mouth and ponytail go on, then the top and jeans.'],
 ['Paint','Colours and surface shine are added: matte cloth, smoother skin, glossy eyes.'],
 ['Skeleton','Joints go inside, at the shoulders, elbows, hips and knees, so she can bend.'],
 ['Turnaround','Three copies show front, side and back, like a character sheet.'],
 ['Motion and physics','She walks, waves and jumps. The ponytail swings under gravity.']];
const EACH=15;let T=0,playing=true,step=-1,last=performance.now();
STEPS.forEach(([n],i)=>{const b=document.createElement('button');b.textContent=`${i+1}. ${n}`;b.style.textAlign='left';b.onclick=()=>{T=i*EACH;step=-1};$('steps').append(b)});
const orb=orbiter(renderer.domElement,{a:1.571,e:.12,d:4.2,min:1.5,max:12});
const dots=[];for(const j of[who.joints.hip,who.joints.chest,who.joints.head,...who.joints.arms,...who.joints.elbows,...who.joints.legs,...who.joints.knees]){
  const d=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:0xffe14d,depthTest:false}));d.scale.setScalar(.035);d.renderOrder=2;j.add(d);dots.push(d)}
function look(s){
  grid.visible=s<6;floor.visible=s>=6;views.forEach(c=>c.root.visible=s===6);
  meshes.forEach(({m,mat:real,scale},i)=>{m.material=s===0?wire:s===1?blockMat:s<4?clay:s===5?new THREE.MeshStandardMaterial({color:real.color,transparent:true,opacity:.3}):real;
    m.scale.copy(scale);if(!m.userData.geo)m.userData.geo=m.geometry;
    m.geometry=s===1&&(m.userData.geo.type==='SphereGeometry'||m.userData.geo.type==='CapsuleGeometry'||m.userData.geo.type==='LatheGeometry')?boxFor(m.userData.geo):m.userData.geo;
    m.visible=s>=3||Math.max(m.userData.geo.type==='LatheGeometry'?1:scale.x,m.userData.geo.type==='CapsuleGeometry'?1:scale.y)>.09});
  who.joints.pony?.forEach(p=>p.m.visible=s>=3);dots.forEach(d=>d.visible=s===5);
  $('title').textContent=`Step ${s+1} of 8: ${STEPS[s][0]}`;$('text').textContent=STEPS[s][1];
  [...$('steps').children].forEach((b,i)=>b.classList.toggle('on',i===s))}
const cache=new Map();
function boxFor(g){if(!cache.has(g)){g.computeBoundingBox();const s=g.boundingBox.getSize(new THREE.Vector3()),c=g.boundingBox.getCenter(new THREE.Vector3());cache.set(g,new THREE.BoxGeometry(s.x*.85,s.y*.85,s.z*.85).translate(c.x,c.y,c.z))}return cache.get(g)}
$('play').onclick=()=>{if(T>=8*EACH-.1)T=0;playing=!playing};
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
  if(playing){T+=dt;if(T>=8*EACH){T=8*EACH-.01;playing=false}}
  const s=Math.min(7,T/EACH|0),u=(T%EACH)/EACH;if(s!==step){step=s;look(s)}
  if(s===0)meshes.forEach((o,i)=>o.m.visible=o.m.visible&&true);
  const t=now/1000,act=s<7?'idle':['walk','wave','jump','talk'][u*4|0];
  who.root.position.y=act==='jump'?Math.abs(Math.sin(t*4))*.35:0;
  who.pose(act,t,act==='talk'?Math.abs(Math.sin(t*11)):0);who.hair(dt||.016,s===7?2:0);
  views.forEach((c,i)=>{c.root.rotation.y=i?Math.PI-.6:1.571;c.pose('idle',t);c.hair(dt||.016,0)});
  who.root.rotation.y=s===6?0:s<6&&!orb.user?Math.sin(T*.35)*1.2:0;
  if(s===6)orb.a=1.571;
  aim({a:orb.a,e:orb.e,d:s===6?Math.max(orb.d,4.8):orb.d},0,.92,0);
  $('bar').style.width=T/(8*EACH)*100+'%';$('play').textContent=playing?'❚❚ Pause':'▶ Play';
  renderer.render(scene,camera)}
requestAnimationFrame(frame);
