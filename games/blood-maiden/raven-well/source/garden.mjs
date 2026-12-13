export function garden(T,root,cfg){
 const world=new T.Scene(),camera=new T.OrthographicCamera(-14,14,8,-8,.2,100);
 camera.position.set(0,24,20);camera.lookAt(0,0,0);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 renderer.setSize(1280,720,false);
 const canvas=renderer.domElement;
 canvas.style.cssText='width:100%;height:100%;object-fit:contain;display:block;background:#0b0813;touch-action:none';
 root.replaceChildren(canvas);world.background=new T.Color(0x17152a);
 const light=new T.DirectionalLight(0xcacafa,2.25);
 light.position.set(-8,15,9);world.add(light,new T.HemisphereLight(0xffefe6,0x454072,1.85));
 const gold=0xf7bd65,ivory=0xffdfae,red=0xaf1e43,rock=0x41364d,dark=0x161322,slate=0x69617a;
 const geo={box:new T.BoxGeometry(),cone:new T.ConeGeometry(.5,1,8),drum:new T.CylinderGeometry(.5,.5,1,10),gem:new T.OctahedronGeometry(.5),loop:new T.TorusGeometry(.5,.023,6,48).rotateX(Math.PI/2),orb:new T.IcosahedronGeometry(.5,1),skirt:new T.CylinderGeometry(.21,.5,1,8)};
 const materials=new Map(),batches=new Map(),tmp=new T.Object3D();
 let seed=73;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const material=(color,glow)=>{let id=color+'-'+glow;if(!materials.has(id))materials.set(id,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true,roughness:.86}));return materials.get(id)};
 function item(parent,type,c,x,y,z,w,h,d=w,glow=false,rz=0,ry=0){
  const m=material(c,glow);
  if(!parent){
   const key=type+'-'+m.uuid;
   if(!batches.has(key))batches.set(key,{type,m,rows:[]});
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,ry,rz);tmp.updateMatrix();
   batches.get(key).rows.push(tmp.matrix.clone());return;
  }
  const a=new T.Mesh(geo[type],m);a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(0,ry,rz);parent.add(a);return a
 }
 const stone=(...v)=>item(null,...v);
 function group(){const g=new T.Group();world.add(g);return g}
 function glow(x,y,z,color,power=8){const p=new T.PointLight(color,power,5);p.position.set(x,y,z);world.add(p);return p}
 stone('box',0x211c32,0,-.45,0,36,.6,28);
 for(let z=-10;z<=10;z++)for(let x=-15;x<=15;x++){
  const road=Math.abs(x)<2||Math.abs(z)<2&&Math.abs(x)<=9;
  const tile=road?[0x706075,0x5c5066,0x665b6c]:[0x353044,0x40394c,0x463c50,0x393546];
  stone('box',tile[Math.floor(rand()*tile.length)],x,-.13+rand()*.024,z,.976,.25,.977)
 }
 for(let i=0;i<680;i++){
  const x=rand()*27-13.5,z=rand()*18-9;
  if(Math.abs(x)<1.85||Math.abs(z)<1.55)continue;
  stone('gem',rand()<.28?0xb64555:0x66546b,x,.025,z,.04+rand()*.09,.025,.18,false,0,rand()*6)
 }
 function tower(x,z,h){
  stone('drum',dark,x,h*.5,z,1.8,h);
  for(let i=0;i<5;i++)stone('drum',i===4?slate:rock,x,h*i/5+.17,z,1.98,.19);
  stone('cone',0x392539,x,h+1.15,z,2.15,2.6);
  stone('gem',gold,x,h+2.58,z,.28,.7);
  for(let i=1;i<4;i++)stone('box',gold,x,h*i/4,z+.87,.17,.48,.13,true)
 }
 for(let i=-6;i<=6;i++){
  let x=i*2.2;
  stone('box',rock,x,.85,-8.7,2.16,1.7,1.2);
  stone('box',slate,x,1.77,-8.7,2.24,.22,1.45);
  stone('box',dark,x,2.12,-8.7,.9,.56,.9);
  if(i%3===0)tower(x,-8.8,3+rand()*2)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<9;i++){
   const z=-7+i*1.9,x=sign*(11.9+rand()*.8);
   stone('drum',dark,x,1,z,.42,2);
   for(let j=0;j<3;j++)stone('cone',j===2?0x43324e:0x241e36,x,1.8+j*.8,z,2.9-j*.67,2.6);
  }
  for(let z of [-4.6,4.9]){
   let x=sign*9.6;
   stone('box',rock,x,.45,z,1.1,.9,1);
   stone('drum',gold,x,1,z,1.2,.16);
   stone('gem',0xff914b,x,1.45,z,.61,1,.58,true);
   glow(x,1.4,z,0xff6420,14)
  }
  for(let i=0;i<19;i++){
   const x=sign*(2.8+rand()*7.3),z=(rand()<.5?-1:1)*(5.8+rand()*2.75);
   stone('box',dark,x,.2,z,.54,.85,.28,false,rand()*.36-.18);
   stone('box',0x65506c,x,.46,z,.81,.16,.24);
   for(let k=0;k<5;k++)stone('gem',k===1?0xef4562:0x744453,x+rand()-.5,.18,z+rand()-.5,.32,.51)
  }
 }
 const altars=cfg.sites.map(({x,z},i)=>{
  stone('drum',dark,x,.06,z,3,.13);stone('drum',slate,x,.16,z,2.5,.16);
  for(const sign of [-1,1]){
   let u=x+sign*1.04;
   stone('box',rock,u,1.14,z-.58,.36,2.3,.47);
   stone('box',gold,u,1.78,z-.58,.44,.14,.54);
   stone('box',slate,x+sign*.52,2.45,z-.58,1.56,.34,.5,false,-sign*.77);
   stone('cone',dark,u,2.5,z-.58,.63,1.16);
   stone('drum',ivory,x+sign*.77,.44,z+.46,.15,.44);
   stone('gem',gold,x+sign*.77,.77,z+.46,.12,.22,.12,true)
  }
  stone('gem',gold,x,3.13,z-.58,.28,.65);
  const aura=group();aura.position.set(x,0,z);
  const ring=item(aura,'loop',0xffb367,0,.29,0,2.23,1,2.23,true);
  const gem=item(aura,'gem',0xff6635,0,1,0,.82,1.49,.82,true);
  item(gem,'gem',ivory,0,.02,.23,.48,.8,.58,true);
  return {aura,gem,ring,light:glow(x,1.36,z,0xff5826,18)}
 });
 const home=cfg.home;
 for(let i=0;i<3;i++)stone('drum',[rock,gold,dark][i],0,.085+i*.09,home.z,3.52-i*.28,.12);
 stone('drum',0x298e9c,0,.34,home.z,2.45,.065);
 const well=item(world,'loop',0x7efaff,0,.4,home.z,2.7,1,2.7,true);
 glow(0,1,home.z,0x22eaff,14);
 for(const {type,m,rows} of batches.values()){
  let inst=new T.InstancedMesh(geo[type],m,rows.length);
  rows.forEach((v,i)=>inst.setMatrixAt(i,v));world.add(inst)
 }
 const witch=group(),cloak=group();witch.add(cloak);
 const shadow=item(witch,'drum',0x19111f,0,.05,0,1.29,.024,.87);
 const robe=item(cloak,'skirt',red,0,.65,0,.99,1.17);
 item(cloak,'drum',gold,0,.85,0,.68,.1);
 item(cloak,'orb',ivory,0,1.26,0,.64,.64);
 item(cloak,'drum',0x32182f,0,1.49,0,1.55,.105);
 item(cloak,'cone',0x451c39,.08,1.91,0,.91,.96,.89,false,-.2);
 item(cloak,'drum',0xff4a56,0,1.59,0,.84,.11);
 item(cloak,'gem',gold,-.35,1.6,.1,.25,.3,.25,true);
 const tail=item(cloak,'box',red,0,.9,-.72,.4,.13,1.35);
 const sparks=[0,1,2].map(()=>item(witch,'gem',0xffd670,0,1,0,.33,.52,.33,true));
 const ghosts=Array.from({length:10},()=>{
  const a=group();
  item(a,'skirt',0x211a3c,0,.69,0,.86,1.23);
  item(a,'orb',0x533577,0,1.22,0,.87,.95);
  item(a,'orb',0x130f24,0,1.19,.26,.74,.68,.46);
  for(const j of [-1,1])item(a,'gem',0xff5580,j*.16,1.22,.51,.134,.21,.1,true);
  item(a,'loop',0xd985e5,0,.08,0,1.05,1,1.05,true);return a
 });
 const rings=[0,1,2].map(()=>item(world,'loop',0xffce92,0,.54,0,2,1,2,true));
 const seals=[0,1,2].map(()=>{
  const a=group();item(a,'loop',0xff305f,0,.09,0,3.8,2,3.8,true);
  for(let i=0;i<6;i++)item(a,'gem',0xff9668,1.8*Math.cos(i*1.047),.23,1.8*Math.sin(i*1.047),.22,.46,.22,true);
  const flame=item(a,'gem',0xff3070,0,.65,0,.51,1.47,.51,true);
  return {a,flame}
 });
 function draw(s,t){
  seals.forEach(({a,flame},i)=>{
   const q=s.seals?.[i];a.visible=!!q&&!q.spent;if(!q)return;
   a.position.set(q.x,0,q.z);a.rotation.y=4*t;flame.scale.y=q.age<1.04?.3:3.8;
   a.scale.setScalar(.9+.1*Math.sin(t*11))
  });
  const pos=s.p||home;witch.position.set(pos.x,0,pos.z);
  cloak.position.y=.26+.08*Math.sin(t*5);cloak.rotation.y=Math.atan2(s.dx||0,s.dz||1);
  cloak.rotation.z=s.walk?.09*Math.sin(t*16):0;cloak.visible=!s.inv||Math.sin(t*24)<.65;
  tail.rotation.x=.23+.19*Math.sin(t*6);
  robe.material=tail.material=material([red,0x3658db,0x418d82][s.role||0],false);
  sparks.forEach((v,i)=>{v.visible=i<(s.carry?.length||0);v.position.set(Math.cos(t*3+2.09*i)*.88,1.5,Math.sin(t*3+2.09*i)*.88)});
  ghosts.forEach((v,i)=>{const e=s.spirits?.[i];v.visible=!!e;if(!e)return;v.position.set(e.x,.12+Math.sin(4*t+i)*.14,e.z);v.scale.y=e.stun?.47:1});
  altars.forEach((v,i)=>{v.aura.visible=!s.carry?.includes(i);v.light.intensity=v.aura.visible?16+Math.sin(t*7+i)*2:0;v.gem.position.y=1.39+.15*Math.sin(t*3+i);v.gem.rotation.y=t*2});
  rings.forEach((v,i)=>{const r=s.rings?.[i];v.visible=!!r;if(!r)return;v.position.set(r.x,.55,r.z);v.scale.setScalar(r.r*2*Math.sin(r.t*2.72))});
  well.scale.setScalar(1+.08*Math.sin(t*4));light.color.set(s.t>=240?0xff9164:cfg.tints[s.realm||0]);
  renderer.render(world,camera)
 }
 return {canvas,draw,dispose(){world.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const a of Object.values(geo))a.dispose();for(const m of materials.values())m.dispose();renderer.dispose();canvas.remove()}}
}
