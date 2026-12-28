// Manual build: a flat CAD drawing that rises into 3D
const schemes=[{accent:mat(0x14a5a0,.4,.35)}],water=mat(0x2bb8d6,.4,.08),glow=mat(0xffe2a8,0,.4,{emissive:0xffc861,emissiveIntensity:.8});
const KEY='sas-draw-current',LIB='sas-draw-library';
let doc=store.get(KEY,{name:'My drawing',ents:[]});
if(location.hash.startsWith('#d='))try{doc=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3)))))}catch(e){alert('That share link is damaged.')}
const LAYERS={Walls:'#e8eef5',Openings:'#ffcc55',Sketch:'#7fe0ff',Site:'#8fd18a',Items:'#d9a0ff',Notes:'#ff8d8d'};
const layerOf=e=>['wall','column','slab','roof','rect'].includes(e.type)?'Walls':['door','window'].includes(e.type)?'Openings':e.type==='road'?'Site':e.type==='item'?'Items':['text','dim'].includes(e.type)?'Notes':'Sketch';
const hidden=new Set();
const TOOLS={select:['Select','S'],wall:['Wall','W'],pline:['Polywall','PL'],rect:['Room','REC'],line:['Line','L'],circle:['Circle','C'],arc:['Arc','A'],polygon:['Polygon','POL'],
 door:['Door','DO'],window:['Window','WIN'],column:['Column','COL'],slab:['Slab','SL'],roof:['Roof','RF'],road:['Road','RD'],item:['Object','I'],text:['Text','T'],dim:['Dimension','DIM'],
 move:['Move','M'],copy:['Copy','CO'],rotate:['Rotate','RO'],scale:['Scale','SC'],mirror:['Mirror','MI'],offset:['Offset','O'],trim:['Trim','TR'],extend:['Extend','EX'],array:['Array','AR'],distance:['Distance','DI']};
const HELP={select:'Click a shape. Shift adds. Drag a box for many.',wall:'Click start, then end. Type a length and press Enter.',pline:'Click points in turn. Enter or right-click ends.',rect:'Click two corners.',line:'A flat sketch line.',circle:'Click centre, then edge (or type a radius).',arc:'Click start, a point on the curve, then end.',polygon:'Click centre, then a corner.',door:'Click on a wall.',window:'Click on a wall.',column:'Click to place.',slab:'Click two corners.',roof:'Click two corners.',road:'Click start and end.',item:'Pick an object in the panel, then click.',text:'Click, then type the words.',dim:'Click two points.',move:'Select first. Click a base point, then the new point.',copy:'Select first. Click base, then each new place. Esc ends.',rotate:'Select first. Click a centre, then type degrees.',scale:'Select first. Click a base, then type a factor.',mirror:'Select first. Click two points of the mirror line.',offset:'Select a line, then type a distance (minus for the other side).',trim:'Click the piece of a wall or line to cut away.',extend:'Click near the end to lengthen.',array:'Select first. Type: columns,rows,spacing e.g. 4,2,3',distance:'Click two points. Area of a room shows in Properties.'};
let tool='wall',pts=[],sel=new Set(),mouse=[0,0],view={x:0,y:0,s:22},undoStack=[],redoStack=[],mode='2d',item='House',carNo=0,boxStart=null,level=0;
const cv=$('plan'),g=cv.getContext('2d');
const snapshot=()=>JSON.stringify(doc.ents);
function change(fn){undoStack.push(snapshot());redoStack=[];fn();save()}
function save(){store.set(KEY,doc);draw();props();if(mode==='3d')build3d()}
function undo(a=undoStack,b=redoStack){if(!a.length)return;b.push(snapshot());doc.ents=JSON.parse(a.pop());sel.clear();save()}
const redo=()=>undo(redoStack,undoStack);
const say=t=>$('log').textContent=t;
// ---- geometry ----
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),dist=(a,b)=>len(sub(a,b)),mid=(a,b)=>mul(add(a,b),.5);
function onSeg(p,a,b){const d=sub(b,a),t=Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1]||1)));return{t,p:add(a,mul(d,t)),d:dist(p,add(a,mul(d,t)))}}
function segments(e){const p=e.pts;
  if(['wall','line','road','dim'].includes(e.type))return[[p[0],p[1]]];
  if(['rect','slab','roof'].includes(e.type)){const[a,b]=p,c=[b[0],a[1]],d=[a[0],b[1]];return[[a,c],[c,b],[b,d],[d,a]]}
  if(e.type==='circle'||e.type==='arc'){const q=curve(e);return q.slice(1).map((v,i)=>[q[i],v])}
  return[]}
function curve(e){const c=e.pts[0],r=e.r,a0=e.a0??0,a1=e.a1??Math.PI*2;return Array.from({length:49},(_,i)=>{const a=a0+(a1-a0)*i/48;return[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]})}
function arc3(a,b,c){const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));if(Math.abs(d)<1e-6)return null;
  const s=p=>p[0]*p[0]+p[1]*p[1],u=[(s(a)*(b[1]-c[1])+s(b)*(c[1]-a[1])+s(c)*(a[1]-b[1]))/d,(s(a)*(c[0]-b[0])+s(b)*(a[0]-c[0])+s(c)*(b[0]-a[0]))/d];
  const ang=p=>Math.atan2(p[1]-u[1],p[0]-u[0]),T=Math.PI*2,n=x=>(x%T+T)%T,a0=ang(a),am=n(ang(b)-a0),a1=n(ang(c)-a0);
  return{type:'arc',pts:[u],r:dist(u,a),a0,a1:a0+(am<a1?a1:a1-T)}}
function cross(a,b,c,d){const r=sub(b,a),s=sub(d,c),k=r[0]*s[1]-r[1]*s[0];if(Math.abs(k)<1e-9)return null;const q=sub(c,a);return{t:(q[0]*s[1]-q[1]*s[0])/k,u:(q[0]*r[1]-q[1]*r[0])/k}}
function pickAt(p){const tol=10/view.s;let best=null,bd=tol;
  for(const e of doc.ents){if(hidden.has(layerOf(e))||(e.lvl||0)!==level)continue;
    let d=Math.min(...segments(e).map(([a,b])=>onSeg(p,a,b).d),Infinity);
    if(['door','window','column','item','text'].includes(e.type))d=dist(p,e.pts[0])-(e.type==='item'?1.5:.5);
    if(d<bd){bd=d;best=e}}
  return best}
function snap(p){
  if($('osnap').checked){let best,bd=12/view.s;for(const e of doc.ents){if((e.lvl||0)!==level)continue;for(const[a,b]of segments(e))for(const q of[a,b,mid(a,b)]){const d=dist(p,q);if(d<bd){bd=d;best=q}}}if(best)return{p:best,snapped:true}}
  if($('gsnap').checked)p=p.map(v=>Math.round(v*2)/2);
  if($('ortho').checked&&pts.length){const a=pts[pts.length-1];p=Math.abs(p[0]-a[0])>Math.abs(p[1]-a[1])?[p[0],a[1]]:[a[0],p[1]]}
  return{p}}
// ---- making and editing ----
function setTool(t){tool=t;pts=[];boxStart=null;say(TOOLS[t][0]+': '+HELP[t]);document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));draw()}
const make=e=>{if(level)e.lvl=level;change(()=>doc.ents.push(e))};
const transform=(e,f,extra={})=>{const n={...e,pts:e.pts.map(f),...extra};return n};
const selected=()=>doc.ents.filter(e=>sel.has(e));
function replaceSel(f){change(()=>{const n=new Set();doc.ents=doc.ents.map(e=>{if(!sel.has(e))return e;const x=f(e);n.add(x);return x});sel=n})}
function addCopies(list){change(()=>{for(const f of list)for(const e of selected())doc.ents.push(transform(e,f))})}
const rotateBy=(c,a)=>p=>{const d=sub(p,c);return[c[0]+d[0]*Math.cos(a)-d[1]*Math.sin(a),c[1]+d[0]*Math.sin(a)+d[1]*Math.cos(a)]};
function explode(){for(const e of selected().filter(e=>e.type==='rect')){sel.delete(e);const w=segments(e).map(([a,b])=>({...e,type:'wall',pts:[a,b]}));doc.ents.splice(doc.ents.indexOf(e),1,...w);w.forEach(x=>sel.add(x))}}
function click(p,shift){
  const hitE=pickAt(p);
  if(tool==='select'){if(!shift)sel.clear();if(hitE)sel.has(hitE)?sel.delete(hitE):sel.add(hitE);return props(),draw()}
  if(['move','copy','rotate','scale','mirror','offset','array'].includes(tool)&&!sel.size){if(hitE){sel.add(hitE);say(TOOLS[tool][0]+': '+HELP[tool]);draw();props()}else say('Select a shape first.');return}
  if(tool==='door'||tool==='window'){let best;for(const e of doc.ents)if((e.lvl||0)===level)for(const[a,b]of ['wall','rect'].includes(e.type)?segments(e):[]){const h=onSeg(p,a,b);if(h.d<12/view.s&&(!best||h.d<best.d))best={...h,a,b}}
    if(!best)return say('Click on a wall.');const d=sub(best.b,best.a);return make({type:tool,pts:[best.p],rot:Math.atan2(d[1],d[0]),w:tool==='door'?1:1.4})}
  if(tool==='column')return make({type:'column',pts:[p],h:+$('height').value});
  if(tool==='item')return make({type:'item',pts:[p],kind:item,n:item==='Car'?+$('car').value:undefined,rot:0});
  if(tool==='text'){const t=prompt('Words to place');if(t)make({type:'text',pts:[p],text:t});return}
  if(tool==='trim')return trim(hitE,p);
  if(tool==='extend')return extend(hitE,p);
  if(tool==='offset')return say('Type the distance and press Enter.');
  if(tool==='array')return say('Type columns,rows,spacing and press Enter.');
  pts.push(p);
  const n=pts.length,[a,b]=pts,h=+$('height').value;
  if(['wall','line','road','dim'].includes(tool)&&n===2){if(dist(a,b)>.05)make({type:tool,pts:[a,b],h});pts=[]}
  else if(tool==='pline'&&n>1){make({type:'wall',pts:[pts[n-2],pts[n-1]],h})}
  else if(['rect','slab','roof'].includes(tool)&&n===2){make({type:tool,pts:[a,b],h});pts=[]}
  else if(tool==='circle'&&n===2){make({type:'circle',pts:[a],r:dist(a,b)});pts=[]}
  else if(tool==='polygon'&&n===2){const s=Math.max(3,Math.min(24,+$('sides').value||6)),q=Array.from({length:s},(_,i)=>rotateBy(a,i/s*Math.PI*2)(b));change(()=>q.forEach((v,i)=>doc.ents.push({type:'wall',pts:[v,q[(i+1)%s]],h,lvl:level})));pts=[]}
  else if(tool==='arc'&&n===3){const e=arc3(...pts);e?make(e):say('Those points are in a straight line.');pts=[]}
  else if(tool==='distance'&&n===2){say(`Distance ${dist(a,b).toFixed(2)} m, angle ${(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI).toFixed(1)} degrees`);pts=[]}
  else if(tool==='move'&&n===2){const d=sub(b,a);replaceSel(e=>transform(e,q=>add(q,d)));pts=[]}
  else if(tool==='copy'&&n===2){const d=sub(b,a);addCopies([q=>add(q,d)]);pts=[a]}
  else if(tool==='mirror'&&n===2){const u=mul(sub(b,a),1/(dist(a,b)||1)),f=q=>{const d=sub(q,a),k=d[0]*u[0]+d[1]*u[1],on=add(a,mul(u,k));return sub(mul(on,2),q)};
    const A=Math.atan2(u[1],u[0]);change(()=>(explode(),selected()).forEach(e=>{const m=transform(e,f);if(e.r&&e.a0!==undefined){m.a0=2*A-e.a0;m.a1=2*A-e.a1}if(e.rot!==undefined)m.rot=2*A-e.rot;doc.ents.push(m)}));pts=[]}
  else if((tool==='rotate'||tool==='scale')&&n===2){pts=[a];say(tool==='rotate'?'Type the angle in degrees.':'Type the scale factor.')}
  draw()}
function cuts(e){const[a,b]=e.pts,t=[];for(const o of doc.ents)if(o!==e)for(const[c,d]of segments(o)){const x=cross(a,b,c,d);if(x&&x.u>=-1e-6&&x.u<=1+1e-6)t.push(x.t)}return t}
function trim(e,p){if(!e||!['wall','line'].includes(e.type))return say('Click a wall or line.');const[a,b]=e.pts,at=onSeg(p,a,b).t,t=cuts(e).filter(v=>v>1e-6&&v<1-1e-6);
  if(!t.length)return say('Nothing crosses it. Use Erase instead.');const lo=Math.max(0,...t.filter(v=>v<at)),hi=Math.min(1,...t.filter(v=>v>at)),P=v=>add(a,mul(sub(b,a),v));
  change(()=>{doc.ents.splice(doc.ents.indexOf(e),1);if(lo>0)doc.ents.push({...e,pts:[a,P(lo)]});if(hi<1)doc.ents.push({...e,pts:[P(hi),b]})})}
function extend(e,p){if(!e||!['wall','line'].includes(e.type))return say('Click a wall or line.');const[a,b]=e.pts,end=dist(p,a)<dist(p,b)?0:1,t=cuts(e).filter(v=>end?v>1+1e-6:v<-1e-6);
  if(!t.length)return say('No line ahead to reach.');const v=end?Math.min(...t):Math.max(...t),q=add(a,mul(sub(b,a),v));change(()=>e.pts[end]=q)}
function erase(){if(!sel.size)return say('Select something, then erase.');change(()=>doc.ents=doc.ents.filter(e=>!sel.has(e)));sel.clear();draw()}
// ---- command line ----
function command(text){
  const t=text.trim().toLowerCase();if(!t){if(tool==='pline')setTool('select');return}
  const found=Object.entries(TOOLS).find(([k,[n,s]])=>t===s.toLowerCase()||t===n.toLowerCase()||t===k);if(found)return setTool(found[0]);
  const words={u:undo,undo,redo,e:erase,erase,'3d':()=>setMode('3d'),'2d':()=>setMode('2d'),all:()=>{sel=new Set(doc.ents);draw()},zoom:fitView,quake,replay};if(words[t])return words[t]();
  const place=t.match(/^(?:add |plant |put |place )?(?:a |an )?(\d+|one|two|three|four|five)? ?(house|tree|pine|lamp|car|person)s?(?: here)?$/);
  if(place){const n=+place[1]||{two:2,three:3,four:4,five:5}[place[1]]||1,k=place[2][0].toUpperCase()+place[2].slice(1);
    change(()=>{for(let i=0;i<n;i++)doc.ents.push({type:'item',kind:k,n:k==='Car'?+$('car').value:undefined,rot:0,pts:[[Math.round(mouse[0])+i*4,Math.round(mouse[1])]],lvl:level})});return}
  const nums=t.replace(/^[@]/,'').split(/[,<]/).map(Number);
  if(nums.some(isNaN))return say('Unknown command. Try W, REC, M, TR, 3D, or "plant 5 trees".');
  if(tool==='array'&&nums.length===3&&sel.size){const[c,r,s]=nums,f=[];for(let i=0;i<Math.min(c,50);i++)for(let j=0;j<Math.min(r,50);j++)if(i||j)f.push(q=>add(q,[i*s,j*s]));return addCopies(f)}
  if(tool==='offset'&&sel.size){const d=nums[0];return change(()=>selected().forEach(e=>{if(e.r)doc.ents.push({...e,r:Math.abs(e.r+d)});else if(e.pts.length===2){const v=sub(e.pts[1],e.pts[0]),n=mul([-v[1],v[0]],d/(len(v)||1));doc.ents.push(transform(e,q=>add(q,n)))}}))}
  if(tool==='rotate'&&pts.length){const c=pts[0],a=nums[0]*Math.PI/180;undoStack.push(snapshot());explode();const before=undoStack.pop();replaceSel(e=>transform(e,rotateBy(c,a),{rot:e.rot!==undefined?e.rot+a:undefined,a0:e.a0!==undefined?e.a0+a:undefined,a1:e.a1!==undefined?e.a1+a:undefined}));undoStack[undoStack.length-1]=before;pts=[];return}
  if(tool==='scale'&&pts.length&&nums[0]>0){const c=pts[0],k=nums[0];replaceSel(e=>transform(e,q=>add(c,mul(sub(q,c),k)),e.r?{r:e.r*k}:{}));pts=[];return}
  const last=pts[pts.length-1];
  if(t.includes('<')&&last){const a=nums[1]*Math.PI/180;return click(add(last,[Math.cos(a)*nums[0],Math.sin(a)*nums[0]]))}
  if(nums.length===2)return click(t[0]==='@'&&last?add(last,nums):nums);
  if(last){const v=sub(snap(mouse).p,last),u=len(v)?mul(v,1/len(v)):[1,0];return click(add(last,mul(u,nums[0])))}
  say('Click a starting point first, or type x,y.')}
// ---- 2D drawing ----
const S=p=>[(p[0]-view.x)*view.s+cv.clientWidth/2,cv.clientHeight/2-(p[1]-view.y)*view.s];
const W=(x,y)=>[(x-cv.clientWidth/2)/view.s+view.x,(cv.clientHeight/2-y)/view.s+view.y];
const path=list=>{g.beginPath();list.forEach((p,i)=>g[i?'lineTo':'moveTo'](...S(p)));g.stroke()};
function label(t,p,c='#98a3b1'){g.fillStyle=c;g.font='12px ui-monospace,monospace';g.fillText(t,...S(p))}
function drawEnt(e,faint){
  const c=sel.has(e)?'#2f9bff':LAYERS[layerOf(e)];g.strokeStyle=g.fillStyle=c;g.globalAlpha=faint?.22:1;g.lineWidth=sel.has(e)?3:e.type==='wall'||e.type==='rect'?Math.max(2,view.s*.2):1.5;g.setLineDash([]);
  const p=e.pts[0],q=S(p);
  if(e.type==='road'){g.lineWidth=view.s*3;g.globalAlpha*=.35;path(e.pts);g.globalAlpha=1;g.lineWidth=1;g.setLineDash([8,8]);path(e.pts)}
  else if(e.type==='slab'||e.type==='roof'){const[a,b]=e.pts,A=S(a),B=S(b);g.globalAlpha*=.18;g.fillRect(A[0],A[1],B[0]-A[0],B[1]-A[1]);g.globalAlpha=faint?.22:1;g.setLineDash(e.type==='roof'?[6,4]:[]);g.strokeRect(A[0],A[1],B[0]-A[0],B[1]-A[1]);label(e.type,mid(a,b),c)}
  else if(e.type==='door'||e.type==='window'){g.save();g.translate(...q);g.rotate(-e.rot);const w=e.w*view.s;g.fillStyle='#10141a';g.fillRect(-w/2,-view.s*.15,w,view.s*.3);
    if(e.type==='door'){g.beginPath();g.moveTo(-w/2,0);g.lineTo(-w/2,-w);g.arc(-w/2,0,w,-Math.PI/2,0);g.stroke()}else{g.strokeRect(-w/2,-view.s*.12,w,view.s*.24)}g.restore()}
  else if(e.type==='column')g.fillRect(q[0]-view.s*.2,q[1]-view.s*.2,view.s*.4,view.s*.4);
  else if(e.type==='item'){g.lineWidth=sel.has(e)?3:1.5;g.beginPath();g.arc(...q,view.s*(e.kind==='House'?1.7:e.kind==='Car'?1.4:.7),0,7);g.stroke();g.font='12px sans-serif';g.fillText(e.kind==='Car'?TYPES[e.n%TYPES.length][0]:e.kind,q[0]-14,q[1]+4)}
  else if(e.type==='text'){g.font=`${Math.max(9,view.s*.6)}px sans-serif`;g.fillText(e.text,...q)}
  else if(e.type==='circle'||e.type==='arc')path(curve(e));
  else if(e.type==='rect'){const[a,b]=e.pts;path([a,[b[0],a[1]],b,[a[0],b[1]],a]);label(`${Math.abs(b[0]-a[0]).toFixed(2)} x ${Math.abs(b[1]-a[1]).toFixed(2)} m`,mid(a,b))}
  else{path(e.pts);if(e.type==='dim'||sel.has(e))label(dist(...e.pts).toFixed(2)+' m',add(mid(...e.pts),[0,5/view.s]),c)}
  g.globalAlpha=1;g.setLineDash([])}
function draw(){
  const w=cv.clientWidth,h=cv.clientHeight,r=devicePixelRatio;if(!w)return;
  if(cv.width!==w*r|0||cv.height!==h*r|0){cv.width=w*r;cv.height=h*r}g.setTransform(r,0,0,r,0,0);
  g.fillStyle='#10141a';g.fillRect(0,0,w,h);
  const step=view.s>12?1:view.s>4?5:20,[x0,y1]=W(0,0),[x1,y0]=W(w,h);g.lineWidth=1;
  for(let x=Math.ceil(x0/step)*step;x<=x1;x+=step){g.strokeStyle=x===0?'#4f6478':x%5===0?'#283241':'#1b222c';path([[x,y0],[x,y1]])}
  for(let y=Math.ceil(y0/step)*step;y<=y1;y+=step){g.strokeStyle=y===0?'#4f6478':y%5===0?'#283241':'#1b222c';path([[x0,y],[x1,y]])}
  for(const e of doc.ents)if(!hidden.has(layerOf(e)))drawEnt(e,(e.lvl||0)!==level);
  const s=snap(mouse),m=S(s.p);
  g.strokeStyle='#ffffff55';g.lineWidth=1;g.beginPath();g.moveTo(m[0],0);g.lineTo(m[0],h);g.moveTo(0,m[1]);g.lineTo(w,m[1]);g.stroke();g.strokeStyle=s.snapped?'#3dff8f':'#fff';g.strokeRect(m[0]-6,m[1]-6,12,12);
  if(pts.length){const a=pts[pts.length-1];g.strokeStyle='#7fe0ff';g.setLineDash([6,5]);
    if(['rect','slab','roof'].includes(tool))path([a,[s.p[0],a[1]],s.p,[a[0],s.p[1]],a]);else path([a,s.p]);g.setLineDash([]);label(dist(a,s.p).toFixed(2)+' m',add(mid(a,s.p),[0,8/view.s]),'#7fe0ff')}
  if(boxStart){const A=S(boxStart),B=S(mouse);g.strokeStyle='#2f9bff';g.strokeRect(A[0],A[1],B[0]-A[0],B[1]-A[1])}
  g.strokeStyle='#ff6b6b';g.lineWidth=2;g.beginPath();g.moveTo(20,h-20);g.lineTo(55,h-20);g.stroke();g.strokeStyle='#5dff9a';g.beginPath();g.moveTo(20,h-20);g.lineTo(20,h-55);g.stroke();g.fillStyle='#fff';g.font='12px sans-serif';g.fillText('X',60,h-16);g.fillText('Y',16,h-60);
  $('coords').textContent=`${s.p[0].toFixed(2)}, ${s.p[1].toFixed(2)}`}
function fitView(){const all=doc.ents.flatMap(e=>e.pts);if(!all.length){view={x:0,y:0,s:22}}else{const X=all.map(p=>p[0]),Y=all.map(p=>p[1]),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y);
  view={x:(a+b)/2,y:(c+d)/2,s:Math.max(2,Math.min(40,.8*Math.min(cv.clientWidth/(b-a+4),cv.clientHeight/(d-c+4))))}}draw()}
// ---- properties, layers, cost, challenges ----
function props(){
  const l=selected(),e=l[0];
  let t=l.length?`${l.length} selected`:'Nothing selected';
  if(l.length===1){t=`${e.type}${e.kind?' ('+e.kind+')':''}`;if(e.type==='wall')t+=`, ${dist(...e.pts).toFixed(2)} m`;if(['rect','slab','roof'].includes(e.type)){const d=sub(e.pts[1],e.pts[0]);t+=`, area ${Math.abs(d[0]*d[1]).toFixed(2)} m²`}if(e.type==='circle')t+=`, area ${(Math.PI*e.r*e.r).toFixed(2)} m²`}
  $('selinfo').textContent=t;
  let wall=0,floor=0,n={};for(const x of doc.ents){if(x.type==='wall')wall+=dist(...x.pts);if(x.type==='rect')wall+=2*(Math.abs(x.pts[1][0]-x.pts[0][0])+Math.abs(x.pts[1][1]-x.pts[0][1]));if(x.type==='slab'){const d=sub(x.pts[1],x.pts[0]);floor+=Math.abs(d[0]*d[1])}const k=x.kind||x.type;n[k]=(n[k]||0)+1}
  $('count').textContent=Object.entries(n).map(([k,v])=>`${v} × ${k}`).join(', ')||'Empty drawing';
  const price=wall*(+$('pWall').value||0)+floor*(+$('pFloor').value||0)+(n.door||0)*(+$('pDoor').value||0)+(n.window||0)*(+$('pWin').value||0);
  $('cost').textContent=`Wall ${wall.toFixed(1)} m, floor ${floor.toFixed(1)} m². Total KSh ${Math.round(price).toLocaleString()}`;
  const cars=n.Car||0,goals=[['A room with a door',n.rect&&n.door],['Parking for 4 cars',cars>=4],['A garden with 5 trees',(n.Tree||0)+(n.Pine||0)>=5],['A gate: two columns and a road',n.column>=2&&n.road]];
  $('goals').textContent=goals.map(([a,ok])=>(ok?'✔ ':'○ ')+a).join('\n')}
// ---- files ----
function refreshFiles(){$('files').innerHTML='<option value="">Open saved…</option>';Object.keys(store.get(LIB,{})).forEach(k=>$('files').add(new Option(k,k)))}
const TEMPLATES={Empty:[],
 'Small house':[{type:'rect',pts:[[-5,-4],[5,4]],h:3},{type:'wall',pts:[[0,-4],[0,4]],h:3},{type:'door',pts:[[-2,-4]],rot:0,w:1},{type:'door',pts:[[0,0]],rot:Math.PI/2,w:1},{type:'window',pts:[[2.5,-4]],rot:0,w:1.4},{type:'window',pts:[[-5,0]],rot:Math.PI/2,w:1.4},{type:'slab',pts:[[-5,-4],[5,4]]},{type:'item',kind:'Tree',pts:[[-8,-3]],rot:0}],
 Village:[0,1,2,3,4,5].map(i=>({type:'item',kind:'House',rot:i>2?Math.PI:0,pts:[[(i%3)*8-8,i>2?7:-7]]})).concat({type:'road',pts:[[-16,0],[16,0]]},{type:'item',kind:'Car',n:3,rot:0,pts:[[0,0]]}),
 'City corner':[{type:'road',pts:[[-20,0],[20,0]]},{type:'road',pts:[[0,-20],[0,20]]},{type:'rect',pts:[[4,4],[12,12]],h:9},{type:'rect',pts:[[-12,4],[-4,10]],h:6},{type:'item',kind:'Lamp',pts:[[3,-3]],rot:0}]};
function exportDXF(){let d='0\nSECTION\n2\nENTITIES\n';for(const e of doc.ents){for(const[a,b]of segments(e))d+=`0\nLINE\n8\n${layerOf(e)}\n10\n${a[0]}\n20\n${a[1]}\n11\n${b[0]}\n21\n${b[1]}\n`;if(e.type==='text')d+=`0\nTEXT\n8\nNotes\n10\n${e.pts[0][0]}\n20\n${e.pts[0][1]}\n40\n0.6\n1\n${e.text}\n`}
  download(doc.name+'.dxf',d+'0\nENDSEC\n0\nEOF\n')}
function exportSTL(){if(!built)start3d();build3d();built.updateMatrixWorld(true);let out='solid model\n';const v=new THREE.Vector3();
  built.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position;
    for(let i=0;i<p.count;i+=3){out+='facet normal 0 0 0\nouter loop\n';for(let k=0;k<3;k++){v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld);out+=`vertex ${v.x.toFixed(3)} ${(-v.z).toFixed(3)} ${v.y.toFixed(3)}\n`}out+='endloop\nendfacet\n'}});
  download(doc.name+'.stl',out+'endsolid model\n')}
function sheet(){const c=document.createElement('canvas');c.width=1600;c.height=1130;const x=c.getContext('2d');draw();
  x.fillStyle='#fff';x.fillRect(0,0,1600,1130);const src=mode==='3d'?renderer.domElement:cv,k=Math.min(1520/src.width,930/src.height);x.drawImage(src,40,40,src.width*k,src.height*k);
  x.strokeStyle='#000';x.lineWidth=3;x.strokeRect(25,25,1550,1080);x.strokeRect(25,985,1550,120);x.fillStyle='#000';x.font='bold 34px sans-serif';x.fillText(doc.name,50,1040,900);x.font='22px sans-serif';
  x.fillText('smithasylumsekers CAD',50,1080);x.fillText(new Date().toLocaleDateString(),1250,1040);x.fillText('Not for construction',1250,1080);download(doc.name+' sheet.png',c.toDataURL())}
// ---- 3D ----
let built,orb,walk=null,keys={},falling=null,replayN=null,nightOn=false,xrayOn=false;
function start3d(){init3d($('view3d'));built=new THREE.Group();scene.add(built);
  const base=new THREE.Mesh(new THREE.BoxGeometry(400,1,400),mat(0x6f8a58,0,1,{map:tex}));base.position.y=-.55;base.receiveShadow=true;scene.add(base);
  orb=orbiter(renderer.domElement,{a:.6,e:.7,d:35});loop()}
const own={wall:mat(0xe6dcc8),slab:mat(0xb8b4aa),roof:mat(0x8a3b30),glass:mat(0x6fb6d9,.5,.1,{transparent:true,opacity:.55}),door:mat(0x8a5a32)};
function box(p,m,sx,sy,sz,x,y,z,ry=0){const o=mesh(p,BOX,m,sx,sy,sz,x,y,z);o.rotation.y=ry;return o}
function wall3d(p,a,b,h,color){
  const L=dist(a,b),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),m=color?mat(new THREE.Color(color)):own.wall,u=mul(sub(b,a),1/(L||1));
  const piece=(s,e,y0,y1,mm=m,th=.25)=>{if(e-s<.02||y1-y0<.02)return;const c=add(a,mul(u,(s+e)/2));box(p,mm,e-s,y1-y0,th,c[0],(y0+y1)/2,-c[1],ang)};
  const holes=doc.ents.filter(o=>(o.type==='door'||o.type==='window')&&onSeg(o.pts[0],a,b).d<.15&&(o.lvl||0)===p.userData.lvl).map(o=>({o,s:onSeg(o.pts[0],a,b).t*L})).sort((x,y)=>x.s-y.s);
  let at=0;for(const{o,s}of holes){const l=Math.max(at,s-o.w/2),r=Math.min(L,s+o.w/2),d=o.type==='door',y0=d?0:.9,y1=Math.min(h,d?2.1:2.1);
    piece(at,l,0,h);piece(l,r,0,y0);piece(l,r,y1,h);piece(l,r,y0,y1,d?own.door:own.glass,.08);at=r}
  piece(at,L,0,h)}
function build3d(){
  falling=null;built.clear();
  for(const e of doc.ents){if(hidden.has(layerOf(e)))continue;
    const lvl=e.lvl||0,p=new THREE.Group();p.position.y=lvl*3;p.userData.lvl=lvl;built.add(p);const h=e.h||3,a=e.pts[0],b=e.pts[1],c=e.color;
    if(e.type==='wall')wall3d(p,a,b,h,c);
    else if(e.type==='rect')for(const[x,y]of segments(e))wall3d(p,x,y,h,c);
    else if(e.type==='circle'||e.type==='arc')for(const[x,y]of segments(e))wall3d(p,x,y,3,c);
    else if(e.type==='line')box(p,schemes[0].accent,dist(a,b),.04,.06,(a[0]+b[0])/2,.03,-(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));
    else if(e.type==='slab'||e.type==='roof'){const m=c?mat(new THREE.Color(c)):e.type==='slab'?own.slab:own.roof,y=e.type==='slab'?.04:h+.15;
      box(p,m,Math.abs(b[0]-a[0])+(e.type==='roof'?.6:0),e.type==='slab'?.08:.3,Math.abs(b[1]-a[1])+(e.type==='roof'?.6:0),(a[0]+b[0])/2,y,-(a[1]+b[1])/2)}
    else if(e.type==='column')box(p,c?mat(new THREE.Color(c)):M.concrete,.4,h,.4,a[0],h/2,-a[1]);
    else if(e.type==='road'){const q=group(p,(a[0]+b[0])/2,0,-(a[1]+b[1])/2);q.rotation.y=Math.atan2(b[1]-a[1],b[0]-a[0]);const L=dist(a,b);box(q,E.road,L,.06,3,0,.03,0);for(let x=-L/2+1;x<L/2;x+=2.5)box(q,M.white,1,.02,.12,x,.07,0)}
    else if(e.type==='item'){const q=group(p,a[0],0,-a[1]);q.rotation.y=e.rot||0;q.userData.item=e;
      if(e.kind==='House')house(q,0,0,0,c?mat(new THREE.Color(c)):E.wall);else if(e.kind==='Tree'||e.kind==='Pine')tree(q,0,0,1.3,e.kind==='Pine');
      else if(e.kind==='Lamp'){mesh(q,CYL,M.barrier,.08,3,.08,0,1.5);mesh(q,BOX,glow,.6,.15,.3,.2,3)}
      else if(e.kind==='Person'){const who=makeChar('builder');q.add(who.root);who.pose('idle',0)}
      else if(e.kind==='Car'){const list=[];carSteps(TYPES[e.n%TYPES.length],e.n%TYPES.length,q,list,[]);list.slice(0,5).forEach(s=>s.build().scale.y=1);
        if(c)q.traverse(o=>{if(o.material?.clearcoat){o.material=o.material.clone();o.material.color.set(c)}})}}
  }
  if(xrayOn)built.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.3;o.material.depthWrite=false}})}
function setMode(m){mode=m;$('view3d').hidden=m!=='3d';cv.hidden=m==='3d';walk=null;replayN=null;
  if(m==='3d'){if(!built)start3d();build3d()}else draw();
  $('b3d').classList.toggle('on',m==='3d');$('b2d').classList.toggle('on',m==='2d')}
function quake(){setMode('3d');built.updateMatrixWorld(true);const all=[];built.traverse(o=>o.isMesh&&all.push(o));
  falling=all.map(o=>{scene.attach(o);built.add(o);return{o,v:new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4),w:(Math.random()-.5)*3,r:Math.min(o.scale.x,o.scale.y,o.scale.z)/2,t:-Math.random()*1.5}});say('Earthquake! Press 3D to rebuild.')}
function replay(){setMode('3d');replayN=0;built.children.forEach(c=>c.visible=false);say('Replaying your build, one part at a time.')}
function startWalk(car){setMode('3d');walk={car,x:0,z:8,a:0,v:0,o:null};
  if(car){walk.o=built.children.flatMap(p=>p.children).find(q=>q.userData.item?.kind==='Car');if(!walk.o){walk=null;return say('Place a car first (Object, then Car).')}walk.x=walk.o.position.x;walk.z=walk.o.position.z;walk.a=walk.o.rotation.y}
  say(car?'Drive with arrow keys or the on-screen arrows. Press 3D to stop.':'Walk with arrow keys or the on-screen arrows. Press 3D to stop.')}
let then=performance.now();
function loop(now=then){requestAnimationFrame(loop);const dt=Math.min(.05,(now-then)/1000);then=now;if(mode!=='3d')return;
  if(falling)for(const f of falling){f.t+=dt;if(f.t<0){f.o.position.x+=Math.sin(now/30)*.02;continue}f.v.y-=9.8*dt;f.o.position.addScaledVector(f.v,dt);f.o.rotation.x+=f.w*dt;
    if(f.o.position.y<f.r){f.o.position.y=f.r;f.v.y*=-.25;f.v.x*=.8;f.v.z*=.8;f.w*=.7}}
  if(replayN!==null){replayN+=dt*Math.max(2,built.children.length/20);built.children.forEach((c,i)=>{c.visible=i<replayN;c.scale.y=c.visible?Math.min(1,replayN-i):1});if(replayN>built.children.length+1)replayN=null}
  if(walk){const f=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0),t=(keys.ArrowLeft||keys.a?1:0)-(keys.ArrowRight||keys.d?1:0);
    if(walk.car){walk.v+=(f*14-walk.v)*dt*1.5;walk.a+=t*dt*1.6*Math.min(1,Math.abs(walk.v)/4)*Math.sign(walk.v)}else{walk.v=f*4;walk.a+=t*dt*2}
    const dx=Math.cos(walk.a),dz=-Math.sin(walk.a),nx=walk.x+dx*walk.v*dt,nz=walk.z+dz*walk.v*dt;
    const blocked=doc.ents.some(e=>!(e.lvl)&&['wall','rect'].includes(e.type)&&segments(e).some(([a,b])=>onSeg([nx,-nz],a,b).d<(walk.car?1:.35)&&!doc.ents.some(o=>o.type==='door'&&dist(o.pts[0],[nx,-nz])<.55)));
    if(blocked)walk.v=0;else{walk.x=nx;walk.z=nz}
    if(walk.o){walk.o.position.set(walk.x,0,walk.z);walk.o.rotation.y=walk.a;camera.position.set(walk.x-dx*9,4,walk.z-dz*9)}else camera.position.set(walk.x,1.7,walk.z);
    camera.lookAt(walk.x+dx*4,walk.o?1:1.6,walk.z+dz*4)}
  else aim(orb,view.x,1,-view.y);
  renderer.render(scene,camera)}
// ---- wiring ----
for(const[k,[n,s]]of Object.entries(TOOLS)){const b=document.createElement('button');b.textContent=n;b.title=s;b.dataset.t=k;b.onclick=()=>{setMode('2d');setTool(k)};
  $(['move','copy','rotate','scale','mirror','offset','trim','extend','array','select'].includes(k)?'gEdit':['door','window','column','slab','roof','road','item'].includes(k)?'gBuild':['text','dim','distance'].includes(k)?'gNote':'gDraw').append(b)}
Object.keys(LAYERS).forEach(n=>{const l=document.createElement('label');l.innerHTML=`<span style="color:${LAYERS[n]}">■ ${n}</span><input type="checkbox" checked>`;l.lastChild.onchange=e=>{e.target.checked?hidden.delete(n):hidden.add(n);save()};$('layers').append(l)});
['House','Tree','Pine','Lamp','Car','Person'].forEach(k=>$('item').add(new Option(k,k)));$('item').onchange=e=>{item=e.target.value;setTool('item')};
TYPES.forEach((r,i)=>$('car').add(new Option(r[0].replace('_',' '),i)));$('car').onchange=()=>{item='Car';$('item').value='Car';setTool('item')};
Object.keys(TEMPLATES).forEach(k=>$('template').add(new Option(k,k)));
$('template').onchange=e=>{const t=TEMPLATES[e.target.value];e.target.value='';if(t&&(!doc.ents.length||confirm('Replace your drawing? Undo can bring it back.'))){change(()=>doc.ents=structuredClone(t));sel.clear();setTimeout(fitView)}};
$('level').onchange=e=>{level=+e.target.value;sel.clear();draw()};
$('color').onchange=e=>{if(!sel.size)return say('Select something first.');replaceSel(x=>({...x,color:e.target.value}))};
$('height').onchange=e=>{if(sel.size)replaceSel(x=>({...x,h:+e.target.value}))};
for(const id of['pWall','pFloor','pDoor','pWin']){$(id).value=store.get('sas-'+id,0)||'';$(id).oninput=e=>{store.set('sas-'+id,+e.target.value);props()}}
const on=(id,f)=>$(id).onclick=f;
on('bUndo',()=>undo());on('bRedo',redo);on('bErase',erase);on('b2d',()=>setMode('2d'));on('b3d',()=>setMode('3d'));on('bFit',fitView);
on('bTop',()=>{setMode('3d');orb.e=1.55;orb.a=0});on('bFront',()=>{setMode('3d');orb.e=.08;orb.a=0});on('bSide',()=>{setMode('3d');orb.e=.08;orb.a=1.571});on('bIso',()=>{setMode('3d');orb.e=.62;orb.a=.785});
on('bWalk',()=>startWalk(false));on('bDrive',()=>startWalk(true));on('bReplay',replay);on('bQuake',quake);
on('bNight',e=>{if(!built)start3d();setMode('3d');nightOn=!nightOn;scene.background.set(nightOn?0x0b1530:0xaec3d6);sun.intensity=nightOn?.1:1.1;hemi.intensity=nightOn?.25:.85;e.target.classList.toggle('on',nightOn)});
on('bXray',e=>{xrayOn=!xrayOn;e.target.classList.toggle('on',xrayOn);setMode('3d')});
on('bSave',()=>{const n=prompt('Name this project',doc.name);if(!n)return;doc.name=n;const l=store.get(LIB,{});l[n]=doc.ents;store.set(LIB,l);save();refreshFiles();say('Saved "'+n+'" in this browser.')});
$('files').onchange=e=>{const n=e.target.value;if(!n)return;change(()=>{doc.name=n;doc.ents=store.get(LIB,{})[n]||[]});sel.clear();fitView()};
on('bNew',()=>{if(confirm('Start an empty drawing? Undo can bring this one back.')){change(()=>doc.ents=[]);sel.clear();draw()}});
on('bPng',()=>{mode==='3d'?download(doc.name+'.png',renderer.domElement.toDataURL()):download(doc.name+'.png',cv.toDataURL())});
on('bSheet',sheet);on('bDxf',exportDXF);on('bStl',()=>{const m=mode;exportSTL();if(m!=='3d')setMode(m)});
on('bShare',async()=>{const u=location.href.split('#')[0]+'#d='+btoa(unescape(encodeURIComponent(JSON.stringify(doc))));try{await navigator.clipboard.writeText(u);say('Share link copied. It works once the site is online.')}catch(e){prompt('Copy this link',u)}});
on('bStudio',()=>{store.set('sas-studio-plot',doc.ents);location.href='studio.html#plot'});
on('bVoice',()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return say('This browser has no voice commands.');const r=new R();r.lang='en-US';say('Listening…');r.onresult=e=>{const t=e.results[0][0].transcript.replace(/\.$/,'');command(t);say('Heard: '+t)};r.onerror=()=>say('Could not hear that.');r.start()});
on('bPanel',()=>$('side').classList.toggle('open'));
$('cmdline').onkeydown=e=>{if(e.key==='Enter'||e.key===' '&&!e.target.value.includes(' ')&&/^[a-z]{1,3}$/i.test(e.target.value)){e.preventDefault();command(e.target.value);e.target.value=''}};
let drag=null;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},touches=new Map();
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=pos(e);touches.set(e.pointerId,p);mouse=W(...p);drag={x:p[0],y:p[1],button:e.button,moved:0,view:{...view}};if(tool==='select'&&e.button===0)boxStart=mouse;draw()});
cv.addEventListener('pointermove',e=>{const p=pos(e);mouse=W(...p);
  if(touches.has(e.pointerId)&&touches.size===2){const q=[...touches].find(([id])=>id!==e.pointerId)[1],old=touches.get(e.pointerId);view.s=Math.max(2,Math.min(120,view.s*Math.hypot(p[0]-q[0],p[1]-q[1])/(Math.hypot(old[0]-q[0],old[1]-q[1])||1)));if(drag)drag.moved=99;boxStart=null}
  else if(drag){drag.moved=Math.max(drag.moved,Math.hypot(p[0]-drag.x,p[1]-drag.y));if(drag.button===1||(drag.button===0&&drag.moved>8&&tool!=='select'&&e.pointerType==='touch')){view.x=drag.view.x-(p[0]-drag.x)/view.s;view.y=drag.view.y+(p[1]-drag.y)/view.s}}
  if(touches.has(e.pointerId))touches.set(e.pointerId,p);draw()});
cv.addEventListener('pointerup',e=>{touches.delete(e.pointerId);const p=W(...pos(e));
  if(drag&&drag.button===0){if(drag.moved<8)click(tool==='select'||['trim','extend','door','window'].includes(tool)?p:snap(p).p,e.shiftKey);
    else if(boxStart){const inside=q=>q[0]>=Math.min(boxStart[0],p[0])&&q[0]<=Math.max(boxStart[0],p[0])&&q[1]>=Math.min(boxStart[1],p[1])&&q[1]<=Math.max(boxStart[1],p[1]);
      if(!e.shiftKey)sel.clear();doc.ents.forEach(x=>(x.lvl||0)===level&&x.pts.every(inside)&&sel.add(x));props()}}
  if(drag?.button===2){pts=[];if(tool==='pline')setTool('select')}
  drag=null;boxStart=null;draw()});
cv.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);drag=boxStart=null});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e),before=W(...p);view.s=Math.max(2,Math.min(120,view.s*(e.deltaY>0?.88:1.14)));const after=W(...p);view.x+=before[0]-after[0];view.y+=before[1]-after[1];draw()},{passive:false});
addEventListener('keydown',e=>{keys[e.key]=true;if(walk&&e.key.startsWith('Arrow'))e.preventDefault();
  if(e.key==='Escape'){pts=[];sel.clear();setTool('select');props()}
  if(/INPUT|SELECT/.test(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo()}else if((e.ctrlKey||e.metaKey)&&e.key==='y'){e.preventDefault();redo()}
  else if(e.key==='Delete'||e.key==='Backspace')erase();else if(!walk&&e.key.length===1&&!e.ctrlKey&&!e.metaKey)$('cmdline').focus()});
addEventListener('keyup',e=>keys[e.key]=false);
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;b.onpointerdown=()=>keys[k]=true;b.onpointerup=b.onpointerleave=()=>keys[k]=false});
new ResizeObserver(draw).observe($('stage'));refreshFiles();setTool('wall');props();setTimeout(fitView,50);
