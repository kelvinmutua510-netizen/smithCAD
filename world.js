// The full site: towers, compound, vehicles, city, scenery and workers
init3d($('stage'));
function form(t,f){
  if(t===0)return{w:7.6-f*.07,s:8.1-f*.07,dx:0,dz:0,ry:f*.07};
  if(t===1)return{w:6.4,s:7.3+Math.sin(f*.65)*.9,dx:0,dz:0,ry:Math.sin(f*.3)*.12};
  const b=f/4|0;return{w:6,s:6.6,dx:[0,.9,-.6,.5][b%4],dz:[0,-.5,.8,-.8][b%4],ry:b%2*.18};
}
// Build plan: each project is exactly 600 simulated seconds
const steps=[],world=group(scene),cars=[];
const towers=[];
const trim=mat(0xf4f1ea,.2,.4),graphite=mat(0x2a3038,.6,.35),paving=mat(0xcfcac0,.1,.7),lawn=mat(0x4f9d55),
  water=mat(0x2bb8d6,.4,.08),wood=mat(0xb07a47),glow=mat(0xffe2a8,0,.4,{emissive:0xffc861,emissiveIntensity:.8});
const schemes=[0x14a5a0,0x2f5fd0,0xc98a4b].map(c=>({glass:mat(c,.75,.12),accent:mat(c,.4,.35,{emissive:c,emissiveIntensity:.25})}));
// Repaints floor by floor from the ground up, then adds vertical fins and a lit crown
function paint(t,n,x,floors){
  const c=schemes[t],extra=group(world,x,0,-36);
  floors.forEach((f,i)=>{if(i%5!==4&&i!==n-1)return;const s=f.children[1].scale.x+.12;
    mesh(extra,ROUND,i===n-1?glow:c.accent,s,.14,s,f.position.x-x,i*1.3+1.2,f.position.z+36).rotation.y=f.rotation.y});
  return {scale:{set y(v){extra.scale.y=Math.max(.01,v);
    floors.slice(0,Math.ceil(v*n)).forEach(f=>f.children.forEach((m,i)=>m.material=i===0?c.glass:i===1?trim:graphite))}}};
}
// Plaza, entrance, pool, lawns, trees, lamps and boundary wall
function compound(t,x){
  const g=group(world,x,0,-36),front=(8-t)/2;
  
  for(const a of[-1,1]){
    mesh(g,BOX,lawn,3,.1,9,a*4.6,.06,7.5);mesh(g,BOX,lawn,12,.1,3,0,.06,a*-10.5);
    for(const z of[4.5,7.5,10.5]){tree(g,a*4.6,z,1,false)}
    for(const z of[5,9]){mesh(g,CYL,graphite,.08,1.6,.08,a*1.9,.8,z);mesh(g,BOX,glow,.35,.2,.35,a*1.9,1.65,z)}
    
  }
  mesh(g,BOX,wood,2.4,.06,12.9-front,0,.05,(12.9+front)/2);
  mesh(g,BOX,schemes[t].accent,4,.25,2,0,1.9,front+1.1);
  for(const a of[-1,1])mesh(g,CYL,graphite,.1,1.9,.1,a*1.7,.95,front+1.9);
  mesh(g,BOX,trim,11,.3,3.4,0,.12,-7);mesh(g,BOX,water,10.4,.1,2.8,0,.3,-7);
  return g;
}
[20,26,16].forEach((n,t)=>{const x=(t-1)*14,floors=[];
  for(let f=0;f<n;f++)towers.push({tool:'Extrude',label:`tower ${t+1}, floor ${f+1}/${n}`,zone:[0,0,-36,34],build(){
    const p=form(t,f),g=group(world,x+p.dx,f*1.3,p.dz-36);g.rotation.y=p.ry;floors.push(g);
    mesh(g,ROUND,M.glass,p.w,1.05,p.w);mesh(g,ROUND,M.white,p.s,.25,p.s,0,1.05);
    for(const a of[-1,1])for(const b of[-.22,.22]){mesh(g,BOX,M.concrete,.08,1.05,.08,a*p.w/2,.52,b*p.w);mesh(g,BOX,M.concrete,.08,1.05,.08,b*p.w,.52,a*p.w/2)}
    return g}});
  towers.push({tool:'Roof',label:`tower ${t+1} roof`,zone:[0,0,-36,34],build(){
    const p=form(t,n-1),g=group(world,x+p.dx,n*1.3,p.dz-36);g.rotation.y=p.ry;
    mesh(g,ROUND,M.white,p.w*.8,.8,p.w*.8);mesh(g,ROUND,M.glass,p.w*.5,.7,p.w*.5,0,.8);mesh(g,CYL,M.white,.1,4,.1,0,3.4);return g}});
  towers.push({tool:'Paint',label:`painting tower ${t+1}`,zone:[0,0,-36,34],build:()=>paint(t,n,x,floors)});
  towers.push({tool:'Compound',label:`tower ${t+1} compound`,zone:[0,0,-36,30],build:()=>compound(t,x)})});
TYPES.forEach((row,i)=>carSteps(row,i,world,fleet,cars));


const arena=[];
const BLOCKS=[];
for(const x of[-52,52])for(let z=-50;z<=20;z+=14)BLOCKS.push([x,z]);
for(let x=-42;x<=42;x+=14)BLOCKS.push([x,-68]);
BLOCKS.push([-20,44],[20,44]);
BLOCKS.forEach(([x,z],i)=>{const zone=[x,0,z,26],kind=i%4;
  arena.push({tool:'Street',label:`city block ${i+1}/21`,zone,build(){const g=group(world,x,0,z);
    mesh(g,BOX,M.concrete,12,.64,12,0,-.33);mesh(g,BOX,E.road,14,.62,2,0,-.33,7);
    for(let a=-5;a<=5;a+=2.5)mesh(g,BOX,M.white,1,.02,.12,a,0,7);return g}});
  arena.push({tool:'Building',label:`city block ${i+1}/21`,zone,build(){const r=rng(i*53+7),g=group(world,x,0,z);
    if(kind===3){mesh(g,BOX,E.oak,10,.1,9,0,.05,-.5);for(let k=0;k<7;k++)tree(g,r()*9-4.5,r()*7-4,.9+r()*.5,k%3===0);
      for(const a of[-2,2])mesh(g,BOX,E.crate,1.6,.4,.5,a,.35,3)}
    else if(kind===2){house(g,-2.6,-1,0,E.wall);house(g,2.6,-1,0,E.brick);tree(g,0,3,1,false)}
    else{const n=4+(r()*6|0),w=6+r()*2.5,m=[M.concrete,E.wall,M.white][i%3];
      for(let f=0;f<n;f++){mesh(g,BOX,M.glass,w,.9,w,0,f*1.25+.45,-.5);mesh(g,BOX,m,w+.3,.35,w+.3,0,f*1.25+1.07,-.5)}
      mesh(g,BOX,E.tin,2,.8,2,1,n*1.25+.6,-1)}
    return g}})});
const site=[],bricks=[0x8e4a37,0x9d5740,0x7d3f30].map(c=>mat(c,0,.95,{map:tex}));
const asphalt=mat(0x55565a,0,.95,{map:tex});
site.push({tool:'Foundation',label:'laying the compound ground',zone:[0,0,-11,120],build(){const g=group(world);
  for(let a=0;a<10;a++)for(let b=0;b<9;b++)mesh(g,BOX,asphalt,12.4,.64,14.8,-55.8+a*12.4,-.35,-70.6+b*14.8);return g}});
const WALL=[[M.concrete,1,.5],[M.glass,1.2,1.6],[graphite,.14,2.27]];
[['back',-62,-78,1,0,124],['left',-62,-78,0,1,133],['right',62,-78,0,1,133],['front',-62,55,1,0,124]].forEach(([side,x,z,dx,dz,len])=>{
  WALL.forEach(([m,tall,y],c)=>site.push({tool:['Panel','Glazing','Capping'][c],label:`${side} boundary wall`,zone:[0,0,0,24],build(){const g=group(world);
    for(let d=2;d<len;d+=4){if(side==='front'&&Math.abs(d-62)<9)continue;
      const t=c===1?.15:.55;mesh(g,BOX,m,dx?3.9:t,tall,dz?3.9:t,x+dx*d,y,z+dz*d)}return g}}))});
site.push({tool:'Gate',label:'installing the entrance',zone:[0,0,55,30],build(){const g=group(world);
  for(const a of[-8,8]){mesh(g,BOX,trim,1,5,1.6,a,2.5,55);mesh(g,BOX,glow,.12,4.4,.12,a*.93,2.5,55.85)}
  mesh(g,BOX,graphite,19,.6,3,0,5.2,55);mesh(g,BOX,glow,17,.1,.1,0,4.85,56.4);mesh(g,BOX,E.road,8,.02,26,0,.002,42);return g}});
site.push({tool:'Road',label:'marking roads and parking bays',zone:[0,0,8,48],build(){const g=group(world);
  for(const z of[-12,28])mesh(g,BOX,E.road,63,.02,3.4,0,0,z);for(const x of[-30,30])mesh(g,BOX,E.road,3.4,.02,40,x,.001,8);
  for(let k=0;k<=10;k++)for(const z of[10,21])mesh(g,BOX,M.white,.12,.03,7.8,-22.5+k*4.5,.01,z);return g}});
for(const list of[site,towers,fleet,arena])list.forEach(s=>steps.push({...s,name:list===site?'Compound':list===towers?'Towers':list===fleet?'Vehicles':'Maps'}));
const base=mesh(scene,BOX,mat(0x5f7f4a,0,1,{map:tex}),760,1,760,0,-1.15,-10);base.castShadow=false;

const limb=new THREE.CapsuleGeometry(.5,1,3,8),skin=[0x8d5524,0xc68642,0x5c3a21].map(c=>mat(c)),
  shirt=[0xd9822b,0x2e6fb7,0xb23a48,0x3d8b5a,0xe5e5e0].map(c=>mat(c)),people=[];
// [chore, x, z]
const JOBS=[['walk',-34,-18],['sweep',-10,-19],['garden',-18,-28],['carry',8,-3],['wash',-20,5],['walk',10,26],['garden',4,-28],
  ['sweep',26,4],['carry',-12,-6],['wash',16,16],['walk',-52,6],['walk',52,-22],['sweep',-20,37],['garden',20,-28],['carry',34,-40],['walk',-28,-66]];
JOBS.forEach(([job,x,z],i)=>{const g=group(scene,x,0,z),body=group(g),s=shirt[i%5],k=skin[i%3];
  const joint=(y,dz,m,len,w)=>{const j=group(body,0,y,dz);mesh(j,limb,m,w,len/2,w,0,-len/2);return j};
  const legs=[-.12,.12].map(d=>joint(.82,d,M.tire,.82,.18)),arms=[-.32,.32].map(d=>joint(1.38,d,s,.65,.13));
  mesh(body,limb,s,.3,.34,.46,0,1.12);mesh(body,BALL,k,.17,.19,.17,0,1.66);
  if(job==='sweep'){mesh(body,CYL,M.trunk,.03,1.4,.03,.5,.7).rotation.z=.5;mesh(body,BOX,E.crate,.2,.15,.5,.85,.08)}
  if(job==='carry')mesh(body,BOX,E.crate,.45,.4,.55,.4,1.1);
  if(job==='wash')mesh(body,CYL,E.box,.2,.35,.2,.5,.18,.4);
  people.push({g,body,legs,arms,job,x,z,p:i*1.7})});
function live(t){people.forEach(q=>{q.g.visible=idx>0;const a=t/300+q.p,moves=q.job==='walk'||q.job==='carry';
  if(moves){const u=t/4000+q.p;q.g.position.x=q.x+Math.sin(u)*6;q.g.rotation.y=Math.cos(u)>0?0:Math.PI}
  q.legs.forEach((l,i)=>l.rotation.z=moves?Math.sin(a+i*Math.PI)*.6:0);
  q.arms.forEach((m,i)=>m.rotation.z=q.job==='carry'?1.2:q.job==='sweep'?.7+Math.sin(a)*.4:q.job==='wash'?1.5+Math.sin(a*2+i*2)*.5:q.job==='garden'?.9+Math.sin(a+i*3)*.3:Math.sin(a+(1-i)*Math.PI)*.5);
  q.body.rotation.z=q.job==='garden'?-.7:0;q.body.position.y=q.job==='garden'?-.12:0})}
// Test drive: a lap of the ring road, then into a marked bay
function drive(c){
  if(!c.path){const sx=-20.25+(c.i%10)*4.5,row=c.i<10;
    c.path=row?[[0,-4],[0,-12],[30,-12],[30,28],[-30,28],[-30,2],[sx,2],[sx,10]]
      :[[0,-4],[0,-12],[-30,-12],[-30,28],[30,28],[30,-12],[-30,-12],[-30,28],[sx,28],[sx,21]];
    c.len=c.path.slice(1).map((p,n)=>Math.hypot(p[0]-c.path[n][0],p[1]-c.path[n][1]))}
  let d=Math.min(1,(sim-(c.start??=sim))/16)*c.len.reduce((a,b)=>a+b),n=0;
  while(n<c.len.length-1&&d>c.len[n])d-=c.len[n++];
  const [ax,az]=c.path[n],[bx,bz]=c.path[n+1],u=Math.min(1,d/c.len[n]);
  c.g.position.set(ax+(bx-ax)*u,0,az+(bz-az)*u);c.g.rotation.y=Math.atan2(az-bz,bx-ax);
}
const turbines=[];
{const r=rng(99),rockMat=mat(0xffffff,0,.95,{vertexColors:true,flatShading:true}),col=new THREE.Color();
 const peak=new THREE.ConeGeometry(1,1,40,18),P=peak.attributes.position,C=[];
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(z,x),
   n=1+.22*Math.sin(a*5+y*9)+.12*Math.sin(a*11-y*23)+.07*Math.sin(a*23+y*41);
   P.setXYZ(i,x*n,y+.025*Math.sin(a*7+y*31)*(.5-y),z*n);
   col.set(y>.2+.07*Math.sin(a*9)?0xf1f4f6:y>-.15?0x6f7072:0x4d6b45);C.push(col.r,col.g,col.b)}
 peak.setAttribute('color',new THREE.Float32BufferAttribute(C,3));peak.computeVertexNormals();
 for(let i=0;i<34;i++){const a=i/34*Math.PI*2,d=210+r()*80,s=35+r()*40,tall=35+r()*55;
   mesh(scene,peak,rockMat,s,tall,s,Math.cos(a)*d,tall/2-.7,Math.sin(a)*d).castShadow=false}
 // lake, highway with light masts, solar farm, wind turbines, forest
 mesh(scene,CYL,E.sea,34,.1,24,-120,-.6,20);mesh(scene,BOX,E.road,12,.1,200,0,-.6,155);
 for(let z=65;z<200;z+=14)for(const a of[-7,7]){mesh(scene,CYL,graphite,.12,5,.12,a,1.8,z);mesh(scene,BOX,glow,1.4,.12,.3,a*.9,4.3,z)}
 for(let i=0;i<48;i++){const o=mesh(scene,BOX,schemes[1].glass,5,.12,2.6,84+(i%8)*6,.4,-45+(i/8|0)*6);o.rotation.x=.45}
 for(let i=0;i<6;i++){const x=-95-(i%2)*25,z=-100+i*17;mesh(scene,CYL,M.white,.5,24,.5,x,11.3,z);
   const hub=group(scene,x,23.5,z+.8);for(let k=0;k<3;k++){const b=group(hub);b.rotation.z=k*2.094;mesh(b,BOX,M.white,.5,9,.15,0,4.5)}turbines.push(hub)}
 for(let i=0;i<150;i++){const a=r()*6.283,d=100+r()*60,x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(Math.abs(x)>15&&!(x>75&&z<15&&z>-55)&&!(x<-80&&z<50))tree(scene,x,z,1.5+r()*1.5,r()<.6)}}
