// Cartoon studio: scenes, characters, timeline, voice, a motion bot (physics) and a prompt bot
const water=mat(0x2bb8d6,.4,.08),glow=mat(0xffe2a8,0,.4,{emissive:0xffc861,emissiveIntensity:.8});
const ACTIONS=['idle','walk','run','wave','jump','sit','talk','build','drive'];
const NAMES={architect:'Amani',builder:'Baraka',child:'Zuri',driver:'Juma',dog:'Simba',robot:'Bolt'};
const stageEl=$('stage'),out=$('out'),octx=out.getContext('2d');
init3d($('hidden'),{fixed:true});renderer.setPixelRatio(1);renderer.setSize(1280,720);camera.aspect=16/9;camera.updateProjectionMatrix();
const orb=orbiter(out,{a:1.571,e:.16,d:8,min:2,max:60});
const clip=(s,d,act,x,z,say='')=>({s,d,act,x,z,say});
const STARTERS={
 'Meet the team':{scene:'Construction site',dur:24,actors:[{kind:'architect',x:-5,z:0,clips:[clip(0,4,'walk',-1,0),clip(4,3,'wave',-1,0,'Hello! I am Amani.'),clip(7,5,'talk',-1,0,'Today we build a house.'),clip(16,3,'jump',-1,0,'Done!')]},
   {kind:'builder',x:5,z:-1,clips:[clip(2,5,'walk',1.5,0),clip(12,4,'build',1.5,0,'Leave it to me.')]},{kind:'dog',x:6,z:2,clips:[clip(5,6,'run',0,1.5),clip(11,10,'sit',0,1.5,'Woof!')]}],events:[{t:14,cmd:'drop 5 balls'}]},
 'The house that built itself':{scene:'Village',dur:30,build:true,actors:[{kind:'child',x:-4,z:3,clips:[clip(0,5,'walk',-1,2),clip(5,5,'talk',-1,2,'Look, the house is building itself!'),clip(22,4,'jump',-1,2,'It is finished!')]},
   {kind:'robot',x:4,z:3,clips:[clip(3,6,'walk',1.5,2),clip(10,6,'talk',1.5,2,'Every brick in its place.'),clip(17,5,'wave',1.5,2)]}],events:[]},
 'Safety first':{scene:'Construction site',dur:26,actors:[{kind:'builder',x:-2,z:0,clips:[clip(0,6,'talk',-2,0,'Always wear a helmet on site.'),clip(14,6,'talk',-2,0,'Watch out for falling things.'),clip(20,4,'wave',-2,0,'Stay safe!')]},
   {kind:'driver',x:5,z:1,clips:[clip(3,6,'walk',1,0),clip(9,4,'talk',1,0,'Where is my helmet?')]}],events:[{t:13,cmd:'drop 6 balls'}]}};
const KEY='sas-studio';
let film=store.get(KEY,null)||structuredClone(STARTERS['Meet the team']);
let T=0,playing=false,selA=0,selC=null,set=new THREE.Group(),people=[],balls=[],solids=[],wind=0,gravity=9.8,weather='clear',fired=new Set(),growers=[];
scene.add(set);
const save=()=>store.set(KEY,film);
// ---- scenes ----
function blockAt(x,z,w,h,d,m){box(x,h/2,z,w,h,d,m);solids.push({x,z,w,d,h})}
function box(x,y,z,w,h,d,m){return mesh(set,BOX,m,w,h,d,x,y,z)}
const SCENES={
 'Construction site'(){ground(0xc2a268);for(let i=0;i<7;i++)box(-9+i*.35,.3+(i%3)*.01,-5,.3,.6,1.4,bricks);blockAt(3.6,-1.6,.8,.6,.8,E.crate);blockAt(-4,-3,1.2,1.2,1.2,E.crate);
   for(let f=0;f<4;f++){box(0,2+f*2,-12,10,.25,6,M.concrete);for(const x of[-4.8,4.8])for(const z of[-14.8,-9.2])box(x,1+f*2,z,.3,2,.3,M.concrete)}
   box(9,6,-9,.5,12,.5,E.crate);box(6,12,-9,8,.4,.4,E.crate);box(3,10.5,-9,.04,3,.04,M.tire);box(3,9,-9,1,.6,1,E.box)},
 Village(){ground(0x6f9a55);box(0,.01,5,60,.02,3,E.road);for(const[x,z]of[[-9,-8],[9,-9],[-12,3]])house(set,x,z,0,E.wall);for(const x of[-6,-3,7,12])tree(set,x,-4-(x%3),1.5,x>0)},
 'City street'(){ground(0x8d9096);box(0,.01,-3,80,.02,5,E.road);for(let x=-30;x<30;x+=4)box(x,.04,-3,2,.02,.15,M.white);for(let i=0;i<9;i++){const h=5+(i*7)%9;box(-32+i*8,h/2,-11,6,h,5,M.glass);for(let f=1;f<h;f+=1.5)box(-32+i*8,f,-11,6.2,.2,5.2,M.white)}for(const x of[-8,8]){box(x,1.6,.0-5.8,.12,3.2,.12,M.barrier);box(x,3.2,-5.6,.5,.15,.4,glow)}},
 Classroom(){ground(0xb07a47);box(0,2.2,-4,12,4.4,.3,E.wall);box(0,2.3,-3.8,5,2,.1,mat(0x1f4a38));box(-6,2.2,0,.3,4.4,8,E.wall);for(const x of[-2.5,0,2.5]){blockAt(x,-1.8,1.2,.75,.7,E.crate)}},
 Park(){ground(0x5f9a48);for(let i=0;i<22;i++){const a=i/22*6.28;tree(set,Math.cos(a)*15,Math.sin(a)*15-4,1.6+(i%3)*.3,i%3===0)}box(0,.02,-6,8,.04,5,water);blockAt(4,-1,1.8,.45,.5,E.crate)},
 'My drawing'(){ground(0x6f9a55);for(const e of store.get('sas-studio-plot',[])){const a=e.pts[0],b=e.pts[1],h=e.h||3;
   const w=(p,q)=>{const o=box((p[0]+q[0])/2,h/2,-(p[1]+q[1])/2,Math.hypot(q[0]-p[0],q[1]-p[1]),h,.25,E.wall);o.rotation.y=Math.atan2(q[1]-p[1],q[0]-p[0])};
   if(e.type==='wall')w(a,b);if(e.type==='rect'){const c=[b[0],a[1]],d=[a[0],b[1]];w(a,c);w(c,b);w(b,d);w(d,a)}if(e.type==='road')box((a[0]+b[0])/2,.02,-(a[1]+b[1])/2,Math.abs(b[0]-a[0])+3,.04,Math.abs(b[1]-a[1])+3,E.road);
   if(e.type==='item'){if(e.kind==='House')house(set,a[0],-a[1],e.rot||0,E.wall);else if(e.kind==='Tree'||e.kind==='Pine')tree(set,a[0],-a[1],1.3,e.kind==='Pine')}}}};
const bricks=mat(0x9d5740);
function ground(c){const o=box(0,-.5,0,200,1,200,mat(c,0,1,{map:tex}));o.castShadow=false}
function loadFilm(){
  set.clear();solids=[];growers=[];SCENES[film.scene]();
  if(film.build){const g=new THREE.Group();set.add(g);const n=set.children.length;for(let y=0;y<10;y++)for(let x=-6;x<6;x++){if(y<6&&Math.abs(x+.5)<1.5&&y<5)continue;mesh(g,BOX,bricks,.48,.28,.3,x*.5+.25,y*.3+.15,-3);growers.push(g.children[g.children.length-1])}
    for(let i=0;i<7;i++){mesh(g,BOX,E.roof,6.6-i*.9,.25,.9,0,3.1+i*.25,-3);growers.push(g.children[g.children.length-1])}}
  people.forEach(p=>scene.remove(p.c.root));
  people=film.actors.map(a=>{const c=makeChar(a.kind);scene.add(c.root);return{a,c,px:0,pz:0,vx:0,vz:0,y:0,vy:0,down:0}});
  selA=Math.min(selA,film.actors.length-1);reset();lists()}
function reset(){balls.forEach(b=>scene.remove(b.m));balls=[];wind=0;gravity=9.8;weather='clear';fired=new Set();people.forEach(p=>Object.assign(p,{px:0,pz:0,vx:0,vz:0,y:0,vy:0,down:0}))}
// ---- prompt bot: plain words become physics ----
function run(text){
  const t=text.toLowerCase(),p=people[selA],n=+(t.match(/\d+/)||[0])[0];let did=[];
  if(/no wind|calm/.test(t)){wind=0;did.push('the wind stops')}else if(/wind|storm/.test(t)){wind=/strong|storm/.test(t)?14:6;if(/left/.test(t))wind=-wind;did.push('wind blows')}
  if(/moon|low gravity/.test(t)){gravity=1.6;did.push('gravity is like the moon')}else if(/normal gravity|earth/.test(t)){gravity=9.8;did.push('gravity is normal')}else if(/heavy/.test(t)){gravity=25;did.push('gravity is heavy')}
  if(/rain/.test(t)){weather=/stop/.test(t)?'clear':'rain';did.push(weather==='rain'?'rain falls':'rain stops')}
  if(/fog/.test(t)){weather='fog';did.push('fog rolls in')}if(/night/.test(t)){weather='night';did.push('night falls')}if(/day|clear/.test(t)){weather='clear';did.push('clear day')}
  if(p&&/jump|hop/.test(t)&&p.y<=ground_(p)+.01){p.vy=/high|big/.test(t)?7:4.5;did.push(NAMES[p.a.kind]+' jumps')}
  if(p&&/push|shove/.test(t)){p.vx=/left/.test(t)?-5:5;did.push(NAMES[p.a.kind]+' is pushed')}
  if(p&&/fall|trip|slip|knock/.test(t)){p.down=2.5;p.vx=2;did.push(NAMES[p.a.kind]+' falls over')}
  if(p&&/throw|launch|fly/.test(t)){p.vy=8;p.vx=4;did.push(NAMES[p.a.kind]+' is launched')}
  if(/ball|box|crate|brick|drop/.test(t)){const count=Math.min(n||1,30),cube=/box|crate|brick/.test(t);
    for(let i=0;i<count;i++){const r=cube?.22:.2,m=new THREE.Mesh(cube?BOX:SPH,soft([0xe0453a,0x2f7de1,0xf2c418,0x3d9a5a][i%4],.4));m.scale.setScalar(cube?r*2:r);m.castShadow=true;scene.add(m);
      const b={m,r,bounce:cube?.2:.75,v:new THREE.Vector3(Math.sin(i*7)*.8,0,Math.cos(i*5)*.8)};m.position.set((p?p.c.root.position.x:0)+Math.sin(i*2.4)*1.2,3+i*.35,(p?p.c.root.position.z:0)+Math.cos(i*3.1)*.8);balls.push(b)}
    while(balls.length>60)scene.remove(balls.shift().m);did.push(`${count} ${cube?'boxes':'balls'} drop`)}
  return did.length?'Prompt bot: '+did.join(', ')+'.':'Prompt bot: try "jump", "push left", "trip", "wind", "moon gravity", "rain", "drop 5 balls".'}
// ---- motion bot: gravity, ground, bumping ----
const ground_=p=>{const x=p.c.root.position.x,z=p.c.root.position.z;return solids.reduce((h,s)=>Math.abs(x-s.x)<s.w/2&&Math.abs(z-s.z)<s.d/2?Math.max(h,s.h):h,0)};
function scripted(a,t){ // where the timeline says this character is
  let x=a.x,z=a.z,face=null,act='idle',say='',u=0;
  for(const c of[...a.clips].sort((q,r)=>q.s-r.s)){if(t<c.s)break;const k=Math.min(1,(t-c.s)/c.d),moving=['walk','run','drive'].includes(c.act);
    if(moving){const dx=c.x-x,dz=c.z-z;if(dx||dz)face=Math.atan2(-dz,dx);if(t<c.s+c.d){act=c.act;say=c.say;x+=dx*k;z+=dz*k}else{x=c.x;z=c.z}}
    else if(t<c.s+c.d){act=c.act;say=c.say;u=t-c.s}}
  return{x,z,face,act,say,u}}
function motion(dt,now){
  for(const p of people){const s=scripted(p.a,T),root=p.c.root;
    p.px+=(p.vx+wind*(p.y>.05?.15:0))*dt;p.pz+=p.vz*dt;if(p.y<=ground_(p)+.02){p.vx*=Math.pow(.05,dt);p.vz*=Math.pow(.05,dt)}
    let x=s.x+p.px,z=s.z+p.pz;
    for(const o of solids){const dx=x-o.x,dz=z-o.z,ox=o.w/2+.25-Math.abs(dx),oz=o.d/2+.25-Math.abs(dz);if(ox>0&&oz>0&&p.y<o.h-.1){if(ox<oz){const d=ox*Math.sign(dx||1);x+=d;p.px+=d}else{const d=oz*Math.sign(dz||1);z+=d;p.pz+=d}}}
    for(const q of people)if(q!==p){const dx=x-q.c.root.position.x,dz=z-q.c.root.position.z,d=Math.hypot(dx,dz);if(d<.55&&d>.001){const k=(.55-d)/d*.5;x+=dx*k;z+=dz*k;p.px+=dx*k;p.pz+=dz*k}}
    root.position.x=x;root.position.z=z;
    const floor=ground_(p);p.vy-=gravity*dt;p.y+=p.vy*dt;if(p.y<floor){p.y=floor;p.vy=p.vy<-5?-p.vy*.2:0}
    // a jump on the timeline follows the same gravity
    let jump=0;if(s.act==='jump'){const v=3.6,period=2*v/gravity+.25,u=s.u%period;jump=Math.max(0,v*u-gravity*u*u/2)}
    root.position.y=p.y+jump;
    const airborne=p.y>floor+.08;
    if(s.face!==null&&['walk','run','drive'].includes(s.act))root.rotation.y=s.face;else if(s.act!=='idle'||T===0){const cam=Math.atan2(-(camera.position.z-z),camera.position.x-x);root.rotation.y+=Math.atan2(Math.sin(cam-root.rotation.y),Math.cos(cam-root.rotation.y))*Math.min(1,dt*4)}
    p.down=Math.max(0,p.down-dt);const lie=p.down>0?Math.min(1,(2.5-p.down)*3,p.down*1.5):0;p.c.body.rotation.z=-lie*1.5;p.c.body.position.y=lie*.15;
    const talking=!!s.say&&T>0,mouth=talking?Math.max(0,voiceLevel()??Math.abs(Math.sin(T*13)*Math.sin(T*5.3))):0;
    p.c.pose(lie?'jump':airborne?'jump':s.act,playing?T:now/1000,mouth);p.c.hair(dt||.016,wind);p.say=talking?s.say:''}
  for(const b of balls){b.v.y-=gravity*dt;b.v.x+=wind*.5*dt;const P=b.m.position;P.addScaledVector(b.v,dt);
    let floor=0;for(const s of solids)if(Math.abs(P.x-s.x)<s.w/2&&Math.abs(P.z-s.z)<s.d/2&&P.y>s.h-.3)floor=Math.max(floor,s.h);
    if(P.y<floor+b.r){P.y=floor+b.r;b.v.y=Math.abs(b.v.y)>1?-b.v.y*b.bounce:0;b.v.x*=.96;b.v.z*=.96}
    for(const q of balls)if(q!==b){const d=P.distanceTo(q.m.position),m=b.r+q.r;if(d<m&&d>.001){const n=P.clone().sub(q.m.position).divideScalar(d);P.addScaledVector(n,(m-d)/2);q.m.position.addScaledVector(n,(d-m)/2);const k=b.v.clone().sub(q.v).dot(n)*.7;if(k<0){b.v.addScaledVector(n,-k);q.v.addScaledVector(n,k)}}}
    for(const p of people){const r=p.c.root.position,dx=P.x-r.x,dz=P.z-r.z,d=Math.hypot(dx,dz);if(d<b.r+.22&&P.y<r.y+1.6&&d>.001){P.x+=dx/d*(b.r+.22-d);P.z+=dz/d*(b.r+.22-d);b.v.x+=dx/d;b.v.z+=dz/d}}
    b.m.rotation.x+=b.v.z*dt/b.r;b.m.rotation.z-=b.v.x*dt/b.r}
}
// ---- sound ----
let ac,speakers,recDest,meter,samples,live=[],nextSfx=0,voices=[];
function audio(){if(ac)return ac;ac=new (window.AudioContext||window.webkitAudioContext)();speakers=ac.createGain();speakers.connect(ac.destination);recDest=ac.createMediaStreamDestination();speakers.connect(recDest);meter=ac.createAnalyser();meter.fftSize=256;meter.connect(speakers);samples=new Uint8Array(256);return ac}
function voiceLevel(){if(!live.length)return null;meter.getByteTimeDomainData(samples);return Math.min(1,Math.max(...samples.map(v=>Math.abs(v-128)))/40)}
function tone(f,dur,vol,type='sine'){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);o.connect(g).connect(speakers);o.start();o.stop(ac.currentTime+dur)}
function ambience(){const s=$('sound').value;if(!ac||s==='none'||T<nextSfx)return;
  if(s==='music'){const n=[262,330,392,440,392,330][Math.floor(T*2)%6];tone(n,.45,.05,'triangle');nextSfx=T+.5}
  else if(s==='hammer'){tone(140,.09,.2,'square');nextSfx=T+(Math.floor(T*3)%4?.45:1.1)}
  else{tone(2200+Math.random()*1400,.12,.04);nextSfx=T+.2+Math.random()*1.4}}
const DB='sas-voices';
function db(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function keepVoices(){try{const d=await db();d.transaction('v','readwrite').objectStore('v').put(voices.map(v=>({at:v.at,blob:v.blob})),'all')}catch(e){}}
async function loadVoices(){try{const d=await db();const list=await new Promise(ok=>{const r=d.transaction('v').objectStore('v').get('all');r.onsuccess=()=>ok(r.result||[])});for(const v of list)await addVoice(v.blob,v.at,false)}catch(e){}}
async function addVoice(blob,at,store_=true){try{const buffer=await audio().decodeAudioData(await blob.arrayBuffer());voices.push({blob,at,buffer});if(store_)keepVoices();lists()}catch(e){note('That audio file could not be read.')}}
function startVoices(){stopVoices();audio().resume();for(const v of voices){const off=T-v.at;if(off>=v.buffer.duration)continue;const s=ac.createBufferSource();s.buffer=v.buffer;s.connect(meter);s.start(ac.currentTime+Math.max(0,-off),Math.max(0,off));s.onended=()=>live=live.filter(x=>x!==s);live.push(s)}}
function stopVoices(){live.forEach(s=>{s.onended=null;try{s.stop()}catch(e){}});live=[];window.speechSynthesis?.cancel()}
let rec,recording=false;
$('mic').onclick=async()=>{if(recording){rec.stop();return}
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[],at=T;rec=new MediaRecorder(stream);
    rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{recording=false;stream.getTracks().forEach(t=>t.stop());$('mic').textContent='● Record voice';$('mic').classList.remove('on');addVoice(new Blob(chunks,{type:rec.mimeType}),at);pause()};
    rec.start();recording=true;$('mic').textContent='■ Stop recording';$('mic').classList.add('on');play();stopVoices()}catch(e){note('The microphone is not available. Allow it, or upload an audio file.')}};
$('upload').onchange=e=>{const f=e.target.files[0];if(f)addVoice(f,T);e.target.value=''};
let spoken=new Set();
function speak(){if(!$('tts').checked||!window.speechSynthesis)return;people.forEach(p=>{const c=p.a.clips.find(c=>c.say&&T>=c.s&&T<c.s+c.d);if(c&&!spoken.has(c)){spoken.add(c);const u=new SpeechSynthesisUtterance(c.say);u.pitch=p.a.kind==='child'?1.6:p.a.kind==='robot'?.5:1;speechSynthesis.speak(u)}})}
// ---- playing and saving video ----
function play(){if(T>=film.dur)seek(0);playing=true;spoken=new Set();startVoices();$('play').textContent='❚❚ Pause'}
function pause(){playing=false;stopVoices();$('play').textContent='▶ Play';if(recorder?.state==='recording')recorder.stop()}
function seek(t){T=Math.max(0,Math.min(film.dur,t));reset();fired=new Set(film.events.filter(e=>e.t<T));film.events.filter(e=>e.t<T&&!/ball|box|drop|jump|push|fall|trip|throw/i.test(e.cmd)).forEach(e=>run(e.cmd));nextSfx=T;spoken=new Set();if(playing)startVoices()}
let recorder;
$('export').onclick=()=>{if(!out.captureStream||!window.MediaRecorder)return note('This browser cannot save video. Try Chrome or Edge.');
  audio().resume();pause();seek(0);const stream=out.captureStream(30);recDest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const type=['video/mp4;codecs=avc1,mp4a','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t)),chunks=[];
  recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:4e6});recorder.ondataavailable=e=>chunks.push(e.data);
  recorder.onstop=()=>{download('my-cartoon.'+(type.includes('mp4')?'mp4':'webm'),new Blob(chunks,{type}));note('Video saved.')};
  recorder.start(1000);play();note(`Saving video: this takes ${Math.ceil(film.dur)} seconds. Keep this tab open and in front.`)};
const note=t=>$('note').textContent=t;
// ---- editor ----
function lists(){
  $('cast').innerHTML='';film.actors.forEach((a,i)=>{const b=document.createElement('button');b.textContent=`${NAMES[a.kind]} (${a.kind})`;b.className=i===selA?'on':'';b.onclick=()=>{selA=i;selC=null;lists()};$('cast').append(b)});
  const tl=$('tracks');tl.innerHTML='';
  const track=(label,items)=>{const r=document.createElement('div');r.className='track';const n=document.createElement('span');n.textContent=label;const lane=document.createElement('div');r.append(n,lane);tl.append(r);
    items.forEach(([s,d,text,fn,on])=>{const c=document.createElement('button');c.textContent=text;c.style.left=s/film.dur*100+'%';c.style.width=Math.max(1,d/film.dur*100)+'%';if(on)c.className='on';c.onclick=fn;lane.append(c)});
    lane.onclick=e=>{if(e.target===lane){const b=lane.getBoundingClientRect();seek((e.clientX-b.left)/b.width*film.dur)}};return lane};
  film.actors.forEach((a,i)=>track(NAMES[a.kind],a.clips.map(c=>[c.s,c.d,c.act+(c.say?' 💬':''),()=>{selA=i;selC=c;seek(c.s+.01);lists()},c===selC])));
  track('Voice',voices.map((v,i)=>[v.at,v.buffer.duration,'🎙 '+(i+1),()=>{if(confirm('Delete this voice recording?')){voices.splice(i,1);keepVoices();lists()}}]));
  track('Physics',film.events.map((e,i)=>[e.t,1,'⚡ '+e.cmd,()=>{if(confirm(`Delete "${e.cmd}"?`)){film.events.splice(i,1);save();lists()}}]));
  track('Camera',(film.cam||[]).map((k,i)=>[k.t,1,'🎥',()=>{if(confirm('Delete this camera point?')){film.cam.splice(i,1);save();lists()}}]));
  if(selC){$('cAct').value=selC.act;$('cStart').value=selC.s;$('cDur').value=selC.d;$('cSay').value=selC.say;$('cX').value=selC.x;$('cZ').value=selC.z}
  $('dur').value=film.dur;$('scene').value=film.scene}
const form=()=>({s:+$('cStart').value||0,d:Math.max(.5,+$('cDur').value||3),act:$('cAct').value,say:$('cSay').value,x:+$('cX').value||0,z:+$('cZ').value||0});
const fit=()=>{for(const a of film.actors)for(const c of a.clips)film.dur=Math.min(360,Math.max(film.dur,Math.ceil(c.s+c.d)))};
$('addClip').onclick=()=>{const a=film.actors[selA];if(!a)return;selC={...form(),s:Math.round(T*2)/2};a.clips.push(selC);fit();save();lists()};
$('setClip').onclick=()=>{if(!selC)return note('Click a clip on the timeline first.');Object.assign(selC,form());fit();save();lists()};
$('copyClip').onclick=()=>{if(!selC)return;selC={...selC,s:selC.s+selC.d};film.actors[selA].clips.push(selC);fit();save();lists()};
$('delClip').onclick=()=>{if(!selC)return;const a=film.actors[selA];a.clips.splice(a.clips.indexOf(selC),1);selC=null;save();lists()};
$('addActor').onclick=()=>{if(film.actors.length>7)return note('Eight characters is the most.');film.actors.push({kind:$('kind').value,x:(film.actors.length%5)-2,z:1,clips:[]});selA=film.actors.length-1;selC=null;save();loadFilm()};
$('delActor').onclick=()=>{if(!film.actors.length)return;film.actors.splice(selA,1);selA=0;selC=null;save();loadFilm()};
$('camKey').onclick=()=>{film.cam??=[];film.cam=film.cam.filter(k=>Math.abs(k.t-T)>.3);film.cam.push({t:T,a:orb.a,e:orb.e,d:orb.d});film.cam.sort((a,b)=>a.t-b.t);save();lists();note('Camera point added. Move time, turn the view, add another.')};
$('send').onclick=()=>{const c=$('prompt').value.trim();if(!c)return;const reply=run(c);note(reply);if(!reply.includes('try "')){film.events.push({t:Math.round(T*10)/10,cmd:c});fired.add(film.events.at(-1));save();lists();if(!playing)play()}$('prompt').value=''};
$('prompt').onkeydown=e=>{if(e.key==='Enter')$('send').onclick()};
$('play').onclick=()=>playing?pause():play();$('rewind').onclick=()=>{pause();seek(0)};$('time').oninput=e=>seek(+e.target.value);
$('dur').onchange=e=>{film.dur=Math.max(5,Math.min(360,+e.target.value||30));save();seek(Math.min(T,film.dur));lists()};
ACTIONS.forEach(a=>$('cAct').add(new Option(a,a)));Object.keys(KINDS).forEach(k=>$('kind').add(new Option(k,k)));Object.keys(SCENES).forEach(k=>$('scene').add(new Option(k,k)));
$('scene').onchange=e=>{film.scene=e.target.value;film.build=false;save();loadFilm()};
Object.keys(STARTERS).forEach(k=>$('starter').add(new Option(k,k)));
$('starter').onchange=e=>{const s=STARTERS[e.target.value];e.target.value='';if(s&&confirm('Open this starter cartoon? It replaces the one on screen.')){pause();film=structuredClone(s);selC=null;save();loadFilm();seek(0)}};
$('newFilm').onclick=()=>{if(confirm('Start an empty cartoon? This removes the clips and voice recordings.')){pause();film={scene:'Park',dur:30,actors:[],events:[]};voices=[];keepVoices();selC=null;save();loadFilm();seek(0)}};
$('bPanel').onclick=()=>$('side').classList.toggle('open');
if(location.hash==='#plot'){film={scene:'My drawing',dur:30,actors:[{kind:'architect',x:-6,z:6,clips:[clip(0,6,'walk',0,4),clip(6,6,'talk',0,4,'Welcome to my design.')]}],events:[]};history.replaceState(null,'','studio.html');save()}
if(!SCENES[film.scene])film.scene='Park';
loadFilm();loadVoices();
const drops=Array.from({length:140},()=>[Math.random(),Math.random()]);
let last=performance.now();const v=new THREE.Vector3();
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);const real=(now-last)/1000;last=now;
  if(playing){T+=Math.min(real,.25);for(const e of film.events)if(!fired.has(e)&&e.t<=T){fired.add(e);run(e.cmd)}ambience();speak();if(T>=film.dur){T=film.dur;pause()}}
  // camera: your points while playing, your mouse otherwise
  let c=orb;const K=film.cam||[];
  if(playing&&K.length){let i=K.findIndex(k=>k.t>T);const a=K[i<0?K.length-1:Math.max(0,i-1)],b=K[i<0?K.length-1:i],u=a===b?0:(T-a.t)/(b.t-a.t),s=u*u*(3-2*u);c={a:a.a+(b.a-a.a)*s,e:a.e+(b.e-a.e)*s,d:a.d+(b.d-a.d)*s}}
  aim(c,0,1,0);
  const sky={clear:0xaec3d6,rain:0x66717d,fog:0xc7ccd1,night:0x0b1530}[weather];scene.background.set(sky);scene.fog??=new THREE.Fog(sky,30,200);scene.fog.color.set(sky);scene.fog.near=weather==='fog'?4:40;scene.fog.far=weather==='fog'?28:220;
  sun.intensity=weather==='night'?.15:weather==='clear'?1.1:.5;hemi.intensity=weather==='night'?.3:.85;
  growers.forEach((m,i)=>m.visible=T===0||i<(T/(film.dur*.7))*growers.length);
  motion(playing||balls.length||people.some(p=>p.vy||p.vx||p.down)?dt:0,now);
  renderer.render(scene,camera);
  const W=out.width,H=out.height;octx.drawImage(renderer.domElement,0,0,W,H);
  if(weather==='rain'){octx.strokeStyle='#cfe3ff88';octx.lineWidth=2;octx.beginPath();for(const[x,y]of drops){const X=(x*W+wind*((y*H+now*.9)%H)*.05+W)%W,Y=(y*H+now*.9)%H;octx.moveTo(X,Y);octx.lineTo(X+wind,Y+22)}octx.stroke()}
  octx.font='600 30px "Segoe UI",sans-serif';octx.textAlign='center';
  for(const p of people){if(!p.say)continue;v.set(p.c.root.position.x,p.c.root.position.y+(p.a.kind==='dog'?1:p.a.kind==='child'?1.45:2.1),p.c.root.position.z).project(camera);
    const words=p.say.split(' '),lines=[''];for(const w of words){const l=lines.at(-1);if(octx.measureText(l+' '+w).width>380&&l)lines.push(w);else lines[lines.length-1]=l?l+' '+w:w}
    const bw=Math.max(...lines.map(l=>octx.measureText(l).width))+36,bh=lines.length*36+20,x=Math.max(bw/2+8,Math.min(W-bw/2-8,(v.x+1)/2*W)),y=Math.max(8,(1-v.y)/2*H-bh-16);
    octx.fillStyle='#fff';octx.beginPath();octx.roundRect?octx.roundRect(x-bw/2,y,bw,bh,18):octx.rect(x-bw/2,y,bw,bh);octx.moveTo(x-10,y+bh);octx.lineTo(x,y+bh+16);octx.lineTo(x+12,y+bh);octx.fill();
    octx.fillStyle='#1c0305';lines.forEach((l,i)=>octx.fillText(l,x,y+38+i*36))}
  $('time').max=film.dur;$('time').value=T;$('clock').textContent=`${T.toFixed(1)} / ${film.dur} s`;
}
requestAnimationFrame(frame);
