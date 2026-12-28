// Shared shapes, materials, houses, trees and the 20 vehicles
// Shared geometry and materials keep memory flat
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(1,1,1,16),CONE=new THREE.ConeGeometry(1,1,8);
const mat=(color,metalness=0,roughness=.8,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});
function groundTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#bbb';g.fillRect(0,0,128,128);
  for(let i=0;i<1500;i++){const v=140+Math.random()*100|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*128,Math.random()*128,2,2)}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);return t}
const tex=groundTex();
const M={concrete:mat(0x9a9a96),glass:mat(0x1d2c3a,.9,.06),white:mat(0xf2f2ee),tire:mat(0x15151a),
  leaf:mat(0x3f8f4a),trunk:mat(0x6b4a2f),barrier:mat(0x8d9096),
  cars:[mat(0xb3121d,.85,.25),mat(0xc9ced4,.9,.25),mat(0x14151a,.8,.25),mat(0x3f6b3a,.1,.9)],
  ground:[0x6f9a55,0xc2a268,0xdfe6ea].map(c=>mat(c,0,1,{map:tex}))};
function mesh(parent,geo,m,sx,sy,sz,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);
  o.castShadow=o.receiveShadow=true;parent.add(o);cap&&cap.push(o);return o}
const group=(parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g};
const rng=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

// Curved shapes, built once and shared
const solid=(draw,depth,bevel=.08)=>{const s=new THREE.Shape();draw(s);
  return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:14}).translate(0,0,-depth/2)};
const ROUND=solid(s=>{const a=.5,r=.18;s.moveTo(-a+r,-a);s.lineTo(a-r,-a);s.quadraticCurveTo(a,-a,a,-a+r);s.lineTo(a,a-r);
  s.quadraticCurveTo(a,a,a-r,a);s.lineTo(-a+r,a);s.quadraticCurveTo(-a,a,-a,a-r);s.lineTo(-a,-a+r);s.quadraticCurveTo(-a,-a,-a+r,-a)},1,0)
  .translate(0,0,.5).rotateX(-Math.PI/2);
const fleet=[];
const primer=mat(0x6d7075,.1,.9),chrome=mat(0xe8edf2,1,.18),
  lamp=mat(0xfff4c2,0,.3,{emissive:0xffe58a,emissiveIntensity:1}),tail=mat(0xff2a2a,0,.3,{emissive:0xff1010,emissiveIntensity:.7});
// name, colour, half length, wheel radius, belt line, nose, windscreen base, roof front, roof rear, rear base, roof height, flag
const TYPES=`Micro f2c418 1.5 .45 1.25 .9 .95 .35 -1.15 -1.45 2.15
Hatchback e8761c 1.9 .48 1.2 .85 .8 0 -1.35 -1.85 1.9
Crossover 1f4fa8 2 .53 1.35 1 .8 0 -1.35 -1.9 2.1
Sedan 1f6b45 2.25 .48 1.18 .85 .8 0 -.9 -1.6 1.82
Coupe 7a2a8c 2.2 .48 1.15 .8 .6 -.2 -.7 -1.7 1.72
Coupe_SUV d4641a 2.15 .55 1.4 1 .8 0 -.8 -1.9 2.15
SUV c8bda6 2.25 .58 1.5 1.25 1 .6 -2 -2.15 2.4
Off-roader c22a22 1.95 .64 1.55 1.4 .7 .55 -1.7 -1.75 2.4 spare
Pick-up 1d4e89 2.5 .6 1.45 1.2 1.1 .6 -.45 -.6 2.25 bed
MPV aeb4ba 2.25 .5 1.3 .9 1.35 .4 -1.9 -2.15 2.25
Wagon 6e1f28 2.3 .48 1.18 .85 .8 0 -1.8 -2.2 1.82
Van eef0f2 2.4 .52 1.4 1 1.65 .95 -2.3 -2.35 2.7 cargo
Sport b31b22 2.1 .5 1.1 .7 .6 -.15 -.5 -1.75 1.65 wing
Cabriolet 14808a 2.15 .48 1.15 .8 .6 .25 0 0 1.6 open
Roadster 8a6a2c 2.15 .5 1.1 .65 .5 .15 0 0 1.5 open
Shooting_brake 45484d 2.25 .5 1.15 .75 .5 -.2 -1.6 -2.1 1.7
Hyper 25272b 2.25 .52 1.14 .6 1 .1 -.4 -1.6 1.58 wing
Muscle 1f5a4a 2.35 .52 1.22 1.05 .4 -.1 -.85 -1.6 1.85
Limousine 101114 3.8 .5 1.2 .9 2.1 1.35 -2.3 -2.8 1.85
Formula c4202a 2.3 .5 1 .6 0 0 0 0 1.4 f1`.split('\n').map(l=>l.split(' '));
const poly=(p,d)=>solid(s=>{s.moveTo(...p[0]);p.slice(1).forEach(q=>s.lineTo(...q))},d,.04);
function carSteps(row,i,parent,fleet,cars){
  const [name,hex,...v]=row,[L,r,belt,nose,f,rf,rr,b,H]=v.map(Number),flag=row[11],f1=flag==='f1',open=flag==='open';
  const m=new THREE.MeshPhysicalMaterial({color:parseInt(hex,16),metalness:.6,roughness:.35,clearcoat:1,clearcoatRoughness:.08}),wx=L-r-.25,zone=[0,0,0,14],skin=[];let car;
  const paintable=o=>(skin.push(o),o);
  const info=(tool,build)=>fleet.push({tool,label:`${name.replace('_',' ')} (${i+1}/${TYPES.length})`,car:i,zone,build});
  info('Chassis',()=>{car=group(parent);cars.push({g:car,i,ready:false});const g=group(car),a=r+.1;
    if(f1){paintable(mesh(g,BOX,primer,3,.4,.7,-.2,.6,0));paintable(mesh(g,CONE,primer,.3,1.8,.25,2,.55,0)).rotation.z=-Math.PI/2}
    else paintable(mesh(g,solid(s=>{s.moveTo(-L+.05,r*.9);s.lineTo(-wx-a,r*.9);s.absarc(-wx,r,a,Math.PI,0,true);s.lineTo(wx-a,r*.9);
      s.absarc(wx,r,a,Math.PI,0,true);s.lineTo(L,r*.9);s.lineTo(L,nose);s.quadraticCurveTo(L-.1,nose+.2,f,belt);
      s.lineTo(-L+.2,belt);s.quadraticCurveTo(-L,belt,-L,belt-.3)},1.74),primer,1,1,1));return g});
  info('Cabin',()=>{const g=group(car);
    if(f1){for(const z of[-.6,.6])paintable(mesh(g,BOX,primer,1.5,.4,.45,-.5,.55,z));paintable(mesh(g,BOX,primer,1.2,.45,.35,-1,1,0));
      mesh(g,BOX,M.tire,.8,.1,.55,.1,1.15,0)}
    else if(open){mesh(g,poly([[f+.2,belt],[rf-.1,H],[rf-.2,H],[f,belt]],1.6),M.glass,1,1,1);
      for(const z of[-.4,.4])mesh(g,BOX,M.trunk,.25,.55,.5,-.55,belt+.25,z)}
    else{mesh(g,poly([[f,belt],[rf,H],[rr,H],[b,belt]],1.46),M.glass,1,1,1);
      paintable(mesh(g,poly([[rf+.12,H-.04],[rf,H+.07],[rr,H+.07],[rr-.1,H-.04]],1.54),primer,1,1,1));
      paintable(mesh(g,BOX,primer,.13,H-belt,1.57,(rf+rr)/2,(H+belt)/2,0));
      if(flag==='cargo')paintable(mesh(g,BOX,primer,L-.2,H-belt,1.62,-L/2-.05,(H+belt)/2,0))}
    if(flag==='bed')for(const z of[-.85,.85])paintable(mesh(g,BOX,primer,L-.75,.25,.12,-(L+.65)/2,belt+.12,z));return g});
  info('Wheels',()=>{const g=group(car);for(const x of[-wx,wx])for(const q of[-1,1]){const z=q*(f1?1.1:.95);
    mesh(g,CYL,M.tire,r,f1?.55:.35,r,x,r,z).rotation.x=Math.PI/2;
    mesh(g,CYL,chrome,r*.66,.04,r*.66,x,r,z+q*(f1?.29:.19)).rotation.x=Math.PI/2;
    for(let k=0;k<5;k++)mesh(g,BOX,M.tire,.07,r*1.1,.03,x,r,z+q*(f1?.32:.22)).rotation.z=k*Math.PI*.4}
    if(flag==='spare')mesh(g,CYL,M.tire,r,.35,r,-L-.25,belt-.2,0).rotation.z=Math.PI/2;return g});
  info('Paint',()=>({scale:{set y(t){skin.forEach((o,k)=>{if(t>k/skin.length)o.material=m})}}}));
  info('Details',()=>{const g=group(car);
    if(f1){mesh(g,BOX,M.tire,.6,.08,2.4,2.6,.35,0);mesh(g,BOX,m,.6,.1,1.8,-2,1.35,0);mesh(g,BOX,M.tire,.3,.8,.1,-1.9,.9,0);return g}
    for(const z of[-.6,.6])mesh(g,BOX,lamp,.1,.12,.45,L+.05,nose-.08,z);
    mesh(g,BOX,tail,.1,.1,1.6,-L-.06,belt-.3,0);mesh(g,BOX,M.tire,.1,.25,1,L+.06,nose-.35,0);
    for(const z of[-1.05,1.05])mesh(g,BOX,m,.22,.15,.25,f-.15,belt+.14,z);
    if(flag==='wing'){mesh(g,BOX,m,.4,.07,1.8,-L+.2,belt+.3,0);for(const z of[-.6,.6])mesh(g,BOX,M.tire,.08,.3,.08,-L+.25,belt+.15,z)}return g});
  info('Test drive',()=>{cars[i].ready=true;return group(car)})}
const BALL=new THREE.IcosahedronGeometry(1,1),ROCK=new THREE.DodecahedronGeometry(1),TUFT=new THREE.ConeGeometry(.07,.35,4),
  GABLE=new THREE.CylinderGeometry(1,1,1,3).rotateZ(Math.PI/2).rotateX(-Math.PI/2);
const E={pine:mat(0x2f5d3a),oak:mat(0x587d32),rock:mat(0x77756d),road:mat(0x55524c,0,1,{map:tex}),sea:mat(0x3d7f8f,.3,.15),
  wall:mat(0xb8a98c),brick:mat(0x8f5a45),roof:mat(0x7a3b30),tin:mat(0x5f6d70,.5,.5),crate:mat(0x9a7440),box:mat(0x3e6b78,.3,.6),sand:mat(0xa8966a)};
function house(g,x,z,ry,wall){const h=group(g,x,0,z);h.rotation.y=ry;mesh(h,BOX,wall,3,1.7,2.2,0,.85);
  mesh(h,GABLE,E.roof,3.3,.9,1.45,0,2.15);mesh(h,BOX,E.crate,.55,1.1,.06,-.5,.55,1.12);
  for(const a of[.6,-1.2])mesh(h,BOX,M.glass,.45,.45,.06,a,1.05,1.12);mesh(h,BOX,E.brick,.3,.8,.3,.9,2.4,0)}
function tree(g,x,z,s,pine){mesh(g,CYL,M.trunk,.1*s,1.4*s,.1*s,x,.7*s,z);
  if(pine)for(let k=0;k<3;k++)mesh(g,CONE,E.pine,(.8-k*.18)*s,1.1*s,(.8-k*.18)*s,x,(1.3+k*.55)*s,z);
  else for(const [a,b,c] of[[0,1.9,0],[.45,1.6,.2],[-.4,1.65,-.25]])mesh(g,BALL,E.oak,.65*s,.55*s,.65*s,x+a*s,b*s,z+c*s)}
