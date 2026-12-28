// Original rounded cartoon characters, built from shapes, with a skeleton and swinging hair
const CAPS={};
function capsule(r,l){return CAPS[r+'_'+l]??=new THREE.CapsuleGeometry(r,l,6,14)}
function limbGeo(r1,r2,len){const k=[r1,r2,len].join();if(CAPS[k])return CAPS[k];const p=[];
  for(let i=0;i<=6;i++){const a=-Math.PI/2+i/6*Math.PI/2;p.push(new THREE.Vector2(Math.cos(a)*r2,-len+Math.sin(a)*r2))}
  p.push(new THREE.Vector2((r1+r2)/2*1.07,-len*.4));
  for(let i=0;i<=6;i++){const a=i/6*Math.PI/2;p.push(new THREE.Vector2(Math.cos(a)*r1,Math.sin(a)*r1))}
  return CAPS[k]=new THREE.LatheGeometry(p,18)}
let HEAD;function headGeo(){if(HEAD)return HEAD;HEAD=new THREE.SphereGeometry(1,48,36);const p=HEAD.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<0){const k=-y;x+=Math.max(0,x)*k*.16;z*=1-k*k*.2;y*=1-.03*k}p.setXYZ(i,x,y,z)}
  HEAD.computeVertexNormals();return HEAD}
const SPH=new THREE.SphereGeometry(1,28,20),DOME=new THREE.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI*.56);
const soft=(c,r=.65)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const KINDS={architect:{skin:0xc98d62,hair:0x3b2013,top:0xf5f1ea,trim:0x1ba8b5,legs:0x35598f,shoe:0xb5672f,pony:true},
  builder:{skin:0x8d5a35,hair:0x17110e,top:0xf08a24,trim:0xf7e53b,legs:0x4a4f58,shoe:0x3b2a1c,helmet:0xf7c600},
  child:{skin:0xd9a074,hair:0x55301a,top:0x3f9e63,trim:0xffffff,legs:0x6d4fa8,shoe:0xd33f3f,pony:true,size:.7,head:1.18},
  driver:{skin:0x6b4128,hair:0x0e0b0a,top:0x2f5fd0,trim:0xffffff,legs:0x23262e,shoe:0x111111,cap:0xc22a2a},
  dog:{},robot:{}};
function makeChar(kind){
  const k=KINDS[kind],root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const J={},put=(p,geo,m,sx,sy,sz,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
  const joint=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g};
  if(kind==='dog'){const fur=soft(0xb9813f),dark=soft(0x4a2f18);J.hip=joint(body,0,.45,0);put(J.hip,capsule(.19,.45),fur,1,1,1).rotation.z=Math.PI/2;
    J.head=joint(J.hip,.42,.22,0);put(J.head,SPH,fur,.2,.19,.19);put(J.head,SPH,fur,.13,.09,.11,.17,-.04,0);put(J.head,SPH,dark,.04,.035,.04,.3,-.02,0);
    for(const s of[-1,1]){put(J.head,SPH,dark,.06,.14,.05,-.04,.04,s*.18);put(J.head,SPH,dark,.025,.03,.025,.17,.05,s*.07)}
    J.mouth=put(J.head,SPH,dark,.06,.01,.06,.17,-.11,0);J.legs=[];for(const x of[-.27,.27])for(const z of[-.12,.12]){const l=joint(J.hip,x,-.08,z);put(l,capsule(.055,.25),fur,1,1,1,0,-.18,0);J.legs.push(l)}
    J.tail=joint(J.hip,-.42,.08,0);put(J.tail,capsule(.035,.25),fur,1,1,1,-.08,.12,0).rotation.z=.7;
  }else if(kind==='robot'){const steel=soft(0xcfd6de,.3),dark=soft(0x2a3038,.4),eye=new THREE.MeshStandardMaterial({color:0x7fe0ff,emissive:0x2fb8ff,emissiveIntensity:1.4});
    J.hip=joint(body,0,.75,0);J.chest=joint(J.hip,0,0,0);put(J.chest,ROUND,steel,.5,.55,.55,0,.05,0);J.head=joint(J.chest,0,.82,0);put(J.head,ROUND,steel,.46,.36,.44,0,-.14,0);
    for(const s of[-1,1])put(J.head,SPH,eye,.04,.065,.065,.23,.04,s*.1);J.mouth=put(J.head,BOX,dark,.02,.02,.2,.235,-.08,0);put(J.head,CYL,dark,.012,.16,.012,0,.3,0);put(J.head,SPH,eye,.04,.04,.04,0,.39,0);
    J.arms=[];J.elbows=[];J.legs=[];J.knees=[];for(const s of[-1,1]){const a=joint(J.chest,0,.52,s*.34),e=joint(a,0,-.28,0);put(a,capsule(.06,.18),dark,1,1,1,0,-.14,0);put(e,capsule(.065,.18),steel,1,1,1,0,-.14,0);J.arms.push(a);J.elbows.push(e);
      const l=joint(J.hip,0,0,s*.15),n=joint(l,0,-.36,0);put(l,capsule(.08,.22),dark,1,1,1,0,-.18,0);put(n,capsule(.085,.22),steel,1,1,1,0,-.18,0);put(n,SPH,dark,.16,.07,.11,.05,-.37,0);J.legs.push(l);J.knees.push(n)}
  }else{
    const skin=soft(k.skin,.55),hair=soft(k.hair,.45),top=soft(k.top),trim=soft(k.trim),jeans=soft(k.legs),shoe=soft(k.shoe,.5),white=soft(0xffffff,.25),iris=soft(0x5a3216,.2),black=soft(0x0b0807,.15),lip=soft(0xa8484a,.4);
    J.hip=joint(body,0,.93,0);put(J.hip,SPH,jeans,.115,.115,.168);J.chest=joint(J.hip,0,.04,0);
    const torso=new THREE.LatheGeometry([[0,-.02],[.14,0],[.108,.14],[.128,.29],[.152,.39],[.148,.46],[.085,.52],[.045,.55],[0,.55]].map(p=>new THREE.Vector2(...p)),28);
    put(J.chest,torso,top,.82,1,1.08);put(J.chest,new THREE.TorusGeometry(.062,.014,10,24),trim,1,1,1.1,.004,.535,0).rotation.x=Math.PI/2;
    put(J.chest,CYL,skin,.048,.12,.048,0,.57,0);
    J.head=joint(J.chest,0,.6,0);J.head.scale.setScalar((k.head||1)*1.12);const H=joint(J.head,0,.17,0);
    put(H,headGeo(),skin,.19,.205,.19);
    put(H,SPH,skin,.024,.022,.022,.192,-.038,0);
    J.eyes=[];for(const s of[-1,1]){const eye=joint(H,.148,.018,s*.077);put(eye,SPH,white,.042,.056,.053);put(eye,SPH,iris,.016,.035,.035,.036,-.002,-s*.006);put(eye,SPH,black,.009,.019,.019,.05,-.002,-s*.006);put(eye,SPH,white,.004,.009,.009,.058,.012,-s*.016);J.eyes.push(eye);
      const brow=put(H,capsule(.007,.05),hair,1,1,1,.176,.1,s*.076);brow.rotation.x=Math.PI/2+s*.12;put(H,SPH,skin,.032,.05,.025,-.005,-.02,s*.188)}
    J.mouth=joint(H,.181,-.09,0);const grin=put(J.mouth,new THREE.TorusGeometry(.036,.007,8,18,Math.PI*.8),lip,1,1,1);grin.rotation.set(0,Math.PI/2,0);grin.rotateZ(Math.PI*1.1);grin.position.y=.018;
    J.open=put(J.mouth,SPH,black,.012,.001,.026,-.004,-.014,0);
    const crown=joint(H,-.012,.012,0);crown.rotation.z=.42;put(crown,DOME,hair,.2,.222,.197);
    put(H,SPH,hair,.125,.18,.186,-.092,-.005,0);const fringe=joint(H,.012,.008,0);fringe.rotation.z=.2;put(fringe,new THREE.SphereGeometry(1,28,8,0,Math.PI*2,0,Math.PI*.3),hair,.206,.224,.204);
    if(k.helmet){const h=soft(k.helmet,.3);put(H,DOME,h,.22,.19,.22,0,.085,0);put(H,CYL,h,.245,.018,.235,.015,.09,0)}
    if(k.cap){const h=soft(k.cap);put(H,DOME,h,.212,.17,.208,0,.08,0);put(H,SPH,h,.12,.016,.11,.2,.11,0)}
    if(k.pony){J.tie=joint(H,-.16,.13,0);put(J.tie,SPH,trim,.045,.045,.045);J.pony=[];
      for(let i=0;i<7;i++){const s=new THREE.Mesh(SPH,hair);s.castShadow=true;root.add(s);J.pony.push({m:s,p:null,o:null,r:[.07,.092,.09,.082,.07,.055,.036][i]})}}
    J.arms=[];J.elbows=[];J.legs=[];J.knees=[];
    for(const s of[-1,1]){const bare=kind==='architect'||kind==='child',upper=bare?skin:top,a=joint(J.chest,0,.45,s*.165),e=joint(a,0,-.26,0);
      put(a,SPH,upper,.058,.058,.058);put(a,limbGeo(.052,.037,.26),upper,1,1,1);put(e,limbGeo(.037,.025,.24),skin,1,1,1);
      put(e,SPH,skin,.032,.056,.027,0,-.29,0);put(e,SPH,skin,.014,.032,.014,.028,-.265,0);J.arms.push(a);J.elbows.push(e);
      const l=joint(J.hip,0,-.02,s*.088),n=joint(l,0,-.43,0);put(l,limbGeo(.096,.062,.43),jeans,1,1,1);put(n,limbGeo(.062,.04,.4),jeans,1,1,1);
      put(n,SPH,shoe,.125,.062,.072,.045,-.43,0);put(n,SPH,white,.132,.02,.076,.045,-.47,0);J.legs.push(l);J.knees.push(n)}
  }
  root.scale.setScalar(k.size||1);
  // pose: action, time in seconds, mouth opening 0..1
  function pose(act,t,talk=0){
    const w=act==='run'?11:6.5,sw=Math.sin(t*w),moving=act==='walk'||act==='run';
    if(kind==='dog'){J.legs.forEach((l,i)=>l.rotation.z=moving?Math.sin(t*w*1.4+(i===0||i===3?0:Math.PI))*.7:act==='sit'&&i<2?1.3:0);
      J.hip.rotation.z=act==='sit'?.5:0;J.hip.position.y=act==='sit'?.34:.45+(moving?Math.abs(sw)*.04:0);J.tail.rotation.x=Math.sin(t*9)*.5;J.mouth.scale.y=.01+talk*.05;J.head.rotation.z=act==='wave'?Math.sin(t*5)*.3:0;return}
    const A=J.arms,E=J.elbows,L=J.legs,N=J.knees;
    for(let i=0;i<2;i++){const s=i?1:-1,p=sw*s;
      A[i].rotation.set(-s*.13,0,0);E[i].rotation.set(0,0,.12);L[i].rotation.set(0,0,0);N[i].rotation.set(0,0,0);
      if(moving){const a=act==='run'?1:.55;L[i].rotation.z=p*a;N[i].rotation.z=-Math.max(0,-Math.cos(t*w)*s)*a*1.5;A[i].rotation.z=-p*a*.85;E[i].rotation.z=act==='run'?1.4:.3}
      else if(act==='sit'){L[i].rotation.z=1.5;N[i].rotation.z=-1.5;A[i].rotation.z=.4;E[i].rotation.z=.6}
      else if(act==='jump'){A[i].rotation.z=2.4;L[i].rotation.z=.5;N[i].rotation.z=-.9}
      else if(act==='drive'){L[i].rotation.z=1.4;N[i].rotation.z=-1.2;A[i].rotation.z=1.1+Math.sin(t*2)*.1*s;E[i].rotation.z=.5}
      else if(act==='build'){if(i){A[i].rotation.z=1+Math.sin(t*9)*.6;E[i].rotation.z=.9}else{A[i].rotation.z=.8;E[i].rotation.z=.5}}
      else if(act==='talk'){A[i].rotation.z=.25+Math.sin(t*2.3+i*2)*.18;E[i].rotation.z=.9+Math.sin(t*3.1+i)*.4}
      else A[i].rotation.z=Math.sin(t*1.4)*.03}
    if(act==='wave'){A[1].rotation.set(-2.6,0,0);E[1].rotation.set(Math.sin(t*9)*.6-.3,0,0)}
    J.hip.position.y=(kind==='robot'?.75:.93)+(moving?Math.abs(sw)*(act==='run'?.07:.03):0)-(act==='sit'||act==='drive'?.42:0);
    J.chest.rotation.z=act==='run'?-.18:act==='build'?-.12:0;J.chest.scale.x=1+Math.sin(t*1.8)*.012;
    J.head.rotation.y=act==='idle'?Math.sin(t*.7)*.2:0;J.head.rotation.z=act==='talk'?Math.sin(t*4)*.05:0;
    if(J.eyes){const blink=(t%3.7)<.12?.15:1;J.eyes.forEach(e=>e.scale.y=blink);J.open.scale.y=.001+talk*.022;J.open.visible=talk>.05}
    else J.mouth.scale.y=.02+talk*.08;
  }
  // hair physics: a chain of weights pulled by gravity and wind (verlet)
  const tie=new THREE.Vector3(),tmp=new THREE.Vector3(),head=new THREE.Vector3();
  function hair(dt,wind){if(!J.pony)return;root.updateMatrixWorld(true);J.tie.getWorldPosition(tie);J.head.getWorldPosition(head);head.y+=.17*root.scale.y;
    let prev=tie;const len=.058*root.scale.y;
    for(const s of J.pony){if(!s.p||s.p.distanceTo(prev)>1){s.p=prev.clone();s.p.y-=len;s.o=s.p.clone()}
      tmp.copy(s.p);const v=s.p.clone().sub(s.o).multiplyScalar(.9);s.p.add(v);s.p.y-=9.8*dt*dt;s.p.x+=wind*dt*dt*(3+Math.sin(performance.now()/130+s.r*90));s.o.copy(tmp);
      for(let n=0;n<2;n++){s.p.sub(prev).setLength(len).add(prev);const d=s.p.distanceTo(head),R=.23*root.scale.y;if(d<R)s.p.sub(head).setLength(R).add(head)}
      s.m.position.copy(s.p);root.worldToLocal(s.m.position);s.m.scale.set(s.r*.8,s.r*1.15,s.r*.8);prev=s.p}}
  return{root,body,joints:J,pose,hair,kind}
}
