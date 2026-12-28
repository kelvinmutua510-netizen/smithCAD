// The self-building simulator. Every part has a time, so the slider can move both ways.
const PROJECT=document.body.dataset.project||'all';
scene.fog=new THREE.Fog(0xaec3d6,240,640);
let idx=1,sim=0; // used by the workers and test drives in world.js
const DUR=PROJECT==='all'?3600:600, T_KEY='sas-watch-'+PROJECT;
// ---- gather steps into chapters ----
const pick=n=>steps.filter(s=>s.name===n);
const comp=pick('Compound'),tow=pick('Towers'),veh=pick('Vehicles'),city=pick('Maps');
const by=(l,re)=>l.filter(s=>re.test(s.tool));
const CH=PROJECT==='all'?[['Setup',0,[]],['2D plan',300,[]],['Foundations',900,by(comp,/Foundation|Road/)],['Towers',1200,by(tow,/Extrude|Roof|Paint/)],
  ['Walls and city',2100,[...by(comp,/Panel|Glazing|Capping|Gate/),...city]],['Vehicles',2700,veh],['Finishing',3120,by(tow,/Compound/)],['Presentation',3420,[]]]
 :{compound:[['2D plan',0,[]],['Ground',90,by(comp,/Foundation|Road/)],['Walls and gate',200,by(comp,/Panel|Glazing|Capping|Gate/)],['Presentation',560,[]]],
   towers:[['2D plan',0,[]],['Floors',60,by(tow,/Extrude|Roof/)],['Paint',420,by(tow,/Paint/)],['Plazas',500,by(tow,/Compound/)],['Presentation',570,[]]],
   vehicles:[['Setup',0,[]],['Assembly',15,veh],['Presentation',580,[]]],
   city:[['2D plan',0,[]],['Blocks',60,city],['Presentation',560,[]]]}[PROJECT];
// ---- build everything once, hidden, and stamp each part with a time ----
const parts=[],swaps=[],carStart={},log=[];
CH.forEach(([name,start,list],c)=>{const end=CH[c+1]?.[1]??DUR,slot=(end-start)/(list.length||1);
  list.forEach((s,i)=>{const t0=start+i*slot;cap=[];const o=s.build();const made=cap;cap=null;
    log.push({t:t0,tool:s.tool,label:s.label});
    if(o.isObject3D){made.forEach((m,k)=>parts.push({t:t0+slot*k/(made.length||1),m}));}
    else{const before=new Map();scene.traverse(m=>m.isMesh&&before.set(m,m.material));o.scale.y=1;
      const changed=[...before].filter(([m,mat0])=>m.material!==mat0);
      changed.forEach(([m,mat0],k)=>{swaps.push({t:t0+slot*k/changed.length,m,from:mat0,to:m.material});m.material=mat0});
      made.forEach(m=>parts.push({t:t0+slot*.9,m}))}
    if(s.tool==='Test drive')carStart[s.car]=t0;
  })});
parts.sort((a,b)=>a.t-b.t);
const carParts=new Set(veh.length?parts.map(p=>p.m):[]);
// ---- the flat drawing that comes first ----
const plan=[];const rect=(x,z,w,d)=>plan.push([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]]);
if(PROJECT==='all'||PROJECT==='compound'){rect(0,-11.5,124,133);for(const z of[-12,28])rect(0,z,63,3.4);for(const x of[-30,30])rect(x,8,3.4,40);for(let k=0;k<10;k++)rect(-20.25+k*4.5,15,4,8)}
if(PROJECT==='all'||PROJECT==='towers')for(const x of[-14,0,14]){rect(x,-36,8,8);rect(x,-36,12,24)}
if(PROJECT==='city')BLOCKS.forEach(([x,z])=>{rect(x,z,12,12);rect(x,z,8,8)});
const planLines=plan.map(p=>{const g=new THREE.BufferGeometry().setFromPoints(p.map(([x,z])=>new THREE.Vector3(x,.12,z)));
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x7fe0ff}));scene.add(l);return l});
const ghost=new THREE.GridHelper(200,100,0x3a6f86,0x2a4a5c);ghost.position.y=.05;scene.add(ghost);
// ---- controls ----
let T=Math.min(store.get(T_KEY,0),DUR),running=false,speed=1,last=performance.now(),xray=false,night=false,chapter=-1,lastCmd=-1;
const orb=orbiter(renderer.domElement,{a:.6,e:.6,d:PROJECT==='vehicles'?60:PROJECT==='towers'?85:150});
const CMD={Foundation:'RECTANG ground slab',Extrude:'EXTRUDE floor profile 1.3',Roof:'EXTRUDE roof cap',Paint:'MATCHPROP apply colour scheme',Compound:'BLOCK insert plaza',Panel:'WALL draw, then COPY along line',Glazing:'ARRAY glass panels',Capping:'ARRAY capping stones',Gate:'INSERT entrance gate',Road:'PLINE road markings',Chassis:'PEDIT vehicle chassis',Cabin:'EXTRUDE cabin glass',Wheels:'MIRROR wheels','Test drive':'ANIPATH test drive',Details:'INSERT lamps and mirrors',Street:'OFFSET street kerbs',Building:'ARRAY floors of building'};
const TEACH={RECTANG:'RECTANG draws a box from two corners.',EXTRUDE:'EXTRUDE pulls a flat shape upward into a solid.',MATCHPROP:'MATCHPROP copies the look of one object to others.',BLOCK:'A block is a ready-made group you can reuse.',WALL:'COPY repeats an object at a new point.',ARRAY:'ARRAY makes many copies at equal spacing.',INSERT:'INSERT places a saved block.',PLINE:'PLINE draws one line made of many segments.',PEDIT:'PEDIT reshapes a polyline.',MIRROR:'MIRROR makes a reflected copy.',ANIPATH:'ANIPATH moves along a path.',OFFSET:'OFFSET makes a parallel copy at a set distance.',LINE:'LINE draws from point to point.',LAYER:'Layers keep different things apart.',UNDO:'UNDO reverses the last step.'};
const fmt=s=>`${String(s/60|0).padStart(2,'0')}:${String(s%60|0).padStart(2,'0')}`;
CH.forEach(([n,s])=>{const b=document.createElement('button');b.textContent=`${fmt(s)}  ${n}`;b.style.textAlign='left';b.onclick=()=>{T=s+.01};$('chapters').append(b)});
$('time').max=DUR;$('time').oninput=e=>{T=+e.target.value};
$('go').onclick=()=>{if(T>=DUR)T=0;running=!running};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{speed=+b.dataset.s;document.querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('on',x===b))});
$('xray').onclick=e=>{xray=!xray;e.target.classList.toggle('on',xray);
  scene.traverse(o=>{if(o.isMesh&&o!==base)for(const m of[].concat(o.material)){m.transparent=xray;m.opacity=xray?.22:1;m.depthWrite=!xray;m.needsUpdate=true}})};
$('night').onclick=e=>{night=!night;e.target.classList.toggle('on',night);const c=night?0x0b1530:0xaec3d6;scene.background.set(c);scene.fog.color.set(c);sun.intensity=night?.12:1.1;hemi.intensity=night?.25:.85;glow.emissiveIntensity=night?2.5:.8};
$('shot').onclick=()=>{renderer.render(scene,camera);download('my-build.png',renderer.domElement.toDataURL())};
$('reset').onclick=()=>{if(confirm('Start this build again from the beginning?')){T=0;running=false}};
$('cert').onclick=()=>{const c=document.createElement('canvas');c.width=1400;c.height=990;const g=c.getContext('2d');
  const name=prompt('Name to print on the certificate');if(!name)return;
  g.fillStyle='#4d0004';g.fillRect(0,0,1400,990);g.strokeStyle='#7fe0ff';g.lineWidth=4;g.strokeRect(30,30,1340,930);g.fillStyle='#fff';g.textAlign='center';
  g.font='bold 52px sans-serif';g.fillText('Certificate of Construction',700,120);g.font='34px sans-serif';g.fillText(name,700,180,1200);
  renderer.render(scene,camera);const s=renderer.domElement,k=Math.min(1200/s.width,640/s.height);g.drawImage(s,700-s.width*k/2,220,s.width*k,s.height*k);
  g.font='22px monospace';g.fillText(`smithasylumsekers CAD  |  ${PROJECT} build  |  ${Math.round(T/DUR*100)}% complete  |  ${new Date().toLocaleDateString()}`,700,925);download('certificate.png',c.toDataURL())};
$('take').onclick=()=>{ // copy the flat plan into the drawing tool
  const ents=plan.flatMap(p=>p.slice(1).map((q,i)=>({type:'wall',pts:[[p[i][0],-p[i][1]],[q[0],-q[1]]],h:2.4})));
  store.set('sas-draw-current',{name:'Taken over from '+PROJECT,ents});location.href='draw.html'};
// The vehicles page lists all 20 so you can jump to one
if(PROJECT==='vehicles')TYPES.forEach((r,i)=>{const b=document.createElement('button');b.textContent=r[0].replace('_',' ');
  b.onclick=()=>{const l=log.find((x,j)=>x.tool==='Chassis'&&veh[j].car===i);T=l.t+.01;running=true};$('gallery').append(b)});
addEventListener('pagehide',()=>store.set(T_KEY,T));setInterval(()=>store.set(T_KEY,T),3000);
let shownT=-1;
function apply(){
  if(T===shownT)return;shownT=T;
  for(const p of parts)p.m.visible=p.t<=T;
  for(const s of swaps)s.m.material=T>=s.t?s.to:s.from;
}
const curPos=new THREE.Vector3(),focus=new THREE.Vector3(),want=new THREE.Vector3();
function frame(now){
  requestAnimationFrame(frame);
  const dt=(now-last)/1000;last=now;
  if(running){T=Math.min(DUR,T+dt*speed);if(T>=DUR)running=false}
  apply();sim=T;
  const c=CH.reduce((a,x,i)=>T>=x[1]?i:a,0),[name,start]=CH[c],end=CH[c+1]?.[1]??DUR,u=(T-start)/(end-start);
  // flat plan: drawn line by line, then stays as a guide
  const planCh=CH.findIndex(x=>x[0]==='2D plan'),pu=planCh<0?0:c>planCh?1:c===planCh?u:0;
  planLines.forEach((l,i)=>{const f=pu*planLines.length-i;l.visible=f>0;l.geometry.setDrawRange(0,Math.max(2,Math.ceil(f*5)))});
  ghost.visible=name==='Setup'||name==='2D plan';
  cars.forEach((car,i)=>{const s=carStart[car.i];if(s!==undefined&&T>=s){car.start=s;drive(car)}else{car.g.position.set(0,0,-4);car.g.rotation.y=0}});
  idx=c>1?1:0;live(now);turbines.forEach(t=>t.rotation.z=now/1400);
  // newest part, newest command
  let n=0,hi=parts.length;while(n<hi){const m=(n+hi)>>1;parts[m].t<=T?n=m+1:hi=m}
  const p=parts[Math.max(0,n-1)];
  let e=null;for(const l of log){if(l.t<=T)e=l;else break}
  let cmd=name==='Setup'?['LAYER create walls, roads, glass, trees','UNITS set metres','GRID on','TITLEBLOCK fill in'][u*4|0]
    :name==='2D plan'?`LINE ${Math.ceil(pu*plan.length)} of ${plan.length} outlines`
    :name==='Presentation'?'3DORBIT present the model':e?`${CMD[e.tool]||e.tool}  (${e.label})`:'';
  if(running&&T%97<4&&c>1&&name!=='Presentation')cmd='UNDO  (that one was too long, drawing it again)';
  $('command').textContent='Command: '+(cmd||'');
  $('teach').textContent=$('teachOn').checked?(TEACH[(cmd||'').split(' ')[0]]||''):'';
  $('info').textContent=`${name}\n${fmt(T)} of ${fmt(DUR)}  |  ${fmt(DUR-T)} left\nParts placed: ${n} of ${parts.length}`;
  $('time').value=T;$('go').textContent=running?'Pause':T>=DUR?'Watch again':T>0?'Resume':'Start';
  // camera follows the work unless you drag
  if(PROJECT==='vehicles'){want.set(0,0,name==='Assembly'?-1:8);if(!orb.user)orb.d+=((name==='Assembly'?18:65)-orb.d)*.03}
  else if(c<=(PROJECT==='all'?1:0))want.set(0,0,-11);
  else if(name==='Presentation')want.set(0,8,-11);
  else p&&p.m.getWorldPosition(want);
  focus.lerp(want,.02);
  if(name==='Presentation'&&running)orb.a+=dt*.2;
  const flat=(name==='2D plan'||name==='Setup')&&!orb.user;
  aim({a:flat?0:orb.a,e:flat?1.55:orb.e,d:orb.d},focus.x,focus.y,focus.z);
  // the drawing cursor
  const cur=$('cur');cur.hidden=!running||!p||c<2&&PROJECT==='all'||name==='Presentation';
  if(!cur.hidden){p.m.getWorldPosition(curPos).project(camera);const w=$('stage').clientWidth,h=$('stage').clientHeight;
    cur.style.left=(curPos.x+1)/2*w+Math.sin(now/90)*3+'px';cur.style.top=(1-curPos.y)/2*h+'px'}
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
