export function ocean(T,root,game){
 const {s,row,lane}=game;
 const world=new T.Scene(),cam=new T.PerspectiveCamera(55,16/9,.15,250);
 const r=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 r.setSize(1280,720,false);
 const canvas=r.domElement;
 canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;background:#071a35;touch-action:none';
 root.replaceChildren(canvas);
 const sky=document.createElement('canvas');sky.width=1024;sky.height=576;
 const ctx=sky.getContext('2d'),tex=new T.CanvasTexture(sky);tex.colorSpace=T.SRGBColorSpace;
 world.background=tex;world.fog=new T.FogExp2(0xffd8ab,.016);
 const lighting=new T.HemisphereLight(0xfff6e6,0x9de9ff,1.66);world.add(lighting);
 const sun=new T.DirectionalLight(0xffdfab,2.08);sun.position.set(12,20,-5);world.add(sun);
 const geo={box:new T.BoxGeometry(),drum:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,8),cliff:new T.CylinderGeometry(.24,.5,1,7),ring:new T.TorusGeometry(1,.081,8,40),gem:new T.OctahedronGeometry(.5),orb:new T.IcosahedronGeometry(.5,1),float:new T.SphereGeometry(.5,16,10),kite:new T.ConeGeometry(.5,1,3)};
 const mats=new Map(),instances=[];
 const mat=(color,luminous=false)=>{
  const k=color+':'+luminous;
  if(!mats.has(k))mats.set(k,luminous?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.86,flatShading:true}));
  return mats.get(k)
 };
 function group(parent=world){const a=new T.Group();parent.add(a);return a}
 function part(g,type,c,x,y,z,w,h,d=w,lit=false){
  const a=new T.Mesh(geo[type],mat(c,lit));a.position.set(x,y,z);a.scale.set(w,h,d);g.add(a);return a
 }
 const deep=0x133451,hull=0x962e20,orange=0xf15b27,ivory=0xfff5cc,teal=0x04cac3,foam=0xc6fff0;
 let seed=1817;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 function horizon(i){
  let storm=i>=8;
  const skyRamp=ctx.createLinearGradient(0,0,0,240);
  skyRamp.addColorStop(0,storm?'#583e86':'#4286bc');skyRamp.addColorStop(.52,storm?'#dd779e':'#ffc195');skyRamp.addColorStop(1,'#ffebb2');
  ctx.fillStyle=skyRamp;ctx.fillRect(0,0,1024,576);
  const halo=ctx.createRadialGradient(707,126,24,707,126,198);
  halo.addColorStop(0,'#fffbad');halo.addColorStop(1,'#ffb87000');
  ctx.fillStyle=halo;ctx.fillRect(490,0,480,315);
  ctx.fillStyle='#fff9d1';ctx.beginPath();ctx.arc(707,126,41,0,Math.PI*2);ctx.fill();
  for(let n=0;n<18;n++){
   ctx.fillStyle=n%2?'#fff2c486':'#ffdad156';ctx.beginPath();
   ctx.ellipse((n*327)%1050,35+(n*79)%130,43+(n*11)%60,1.4+(n%4),-.026,0,Math.PI*2);ctx.fill()
  }
  tex.needsUpdate=true
 }
 let lastSky=-1;
 const plane=new T.PlaneGeometry(270,175,122,115);plane.rotateX(-Math.PI/2);
 const sea=new T.Mesh(plane,new T.MeshStandardMaterial({color:0x077d9a,metalness:.14,roughness:.27,flatShading:true}));
 sea.position.set(0,-.08,-65);world.add(sea);
 const pos=plane.attributes.position;
 const wave=(x,z,t)=>Math.sin(z*1.5+x*.35+t)*.109+Math.sin(x*.94-z*.39+t*.57)*.105+Math.cos(x*.19+z*.25+t*.19)*.12;
 const ghost=new T.Object3D();
 function batch(type,color,n,lit){
  const a=new T.InstancedMesh(geo[type],mat(color,lit),n);a.frustumCulled=false;world.add(a);instances.push(a);return a
 }
 function stamp(a,j,x,y,z,w,h,d,rot=0){
  ghost.position.set(x,y,z);ghost.rotation.set(0,rot,0);ghost.scale.set(w,h,d);ghost.updateMatrix();a.setMatrixAt(j,ghost.matrix)
 }
 const flecks=Array.from({length:470},()=>[rnd()*60-30,rnd()*80,rnd()*.96+.1,rnd()*.5]);
 const glints=batch('gem',0xa1ffef,470,true),shine=batch('gem',0xffe9ac,170,true),spray=batch('orb',foam,112,true);
 const islands=[];
 for(const sign of [-1,1])for(let i=0;i<10;i++){
  const g=group(),size=2+rnd()*5;
  g.position.x=sign*(16+rnd()*8);
  const h=4+rnd()*15;
  for(let k=0;k<3;k++){
   const ht=h*(1-k*.32),wd=size*(1-k*.1);
   const a=part(g,'cliff',[0x365978,0x344463,0x426e81][k],k*2.9*sign,ht*.38,k*1.7,wd,ht);
   a.rotation.y=rnd()*3;
   part(g,'cliff',0x258a74,k*2.9*sign,ht*.88,k*1.7,wd*.55,.57).rotation.y=a.rotation.y
  }
  if(i%3===0){
   const base=h*.88;
   part(g,'cliff',ivory,0,base+1.6,0,1.73,3.5);
   part(g,'drum',orange,0,base+3.2,0,1.64,.5);
   part(g,'drum',0xffec8b,0,base+3.9,0,1,1,1,true);
   part(g,'cone',hull,0,base+4.72,0,1.93,.93)
  }
  islands.push({g,offset:i*14+rnd()*6})
 }
 const gates=Array.from({length:4},()=>{
  const a=group(),lo=group(a),hi=group(a),rock=group(a);
  const arch=part(lo,'ring',0x4dffbf,0,.64,0,2.32,2.32,2.32,true);
  const gold=part(hi,'ring',0xffbd32,0,3.48,0,2.19,2.19,2.19,true);
  for(let sign of [-1,1]){
   part(lo,'drum',deep,2.28*sign,.66,0,.41,1.6);
   part(lo,'drum',ivory,2.28*sign,.94,0,.48,.43);
   part(lo,'orb',0xb5ffc3,2.28*sign,1.65,0,.57,.57,.57,true);
   part(hi,'gem',ivory,2.17*sign,3.48,0,.47,.72,.47,true);
   part(rock,'cliff',0x273953,sign*.91,1.28,.09,2.09,3.76).rotation.z=-sign*.26;
   part(rock,'box',0xff4b38,sign*.32,2.4,1.19,.26,1.89,.23,true).rotation.z=sign*.74
  }
  part(rock,'cone',0x324b6b,0,1.97,0,2.9,5);
  part(rock,'drum',0x65f8df,0,.13,0,4.3,.1,3.8);
  const coin=part(hi,'gem',0xfff4a6,0,3.5,0,1.45,1.95,1.41,true);
  const pearl=part(lo,'orb',0xdffff6,0,1.12,0,.95,.95,.95,true);
  const beam=part(hi,'box',0xffbc45,0,.15,6,.26,.12,9,true);
  return {a,lo,hi,rock,coin,pearl,arch,gold,beam}
 });
 const boat=group(),h=group(boat);
 const disc=part(world,'drum',0x075577,0,.04,0,2.6,.03,3.4);
 for(const x of [-1.17,-.57,0,.57,1.17]){
  let f=part(h,'drum',Math.abs(x)>1?orange:0xbc6334,x,0,0,.61,3.48,.61);f.rotation.x=Math.PI/2;
  for(const z of [-1.3,1.3])part(h,'drum',0x483840,x,0,z,.64,.19,.64).rotation.x=Math.PI/2;
  part(h,'drum',ivory,x,0,1.755,.43,.035,.43).rotation.x=Math.PI/2
 }
 for(let z=-1.4;z<=1.5;z+=.36)part(h,'box',z>1?0xffcd75:0xeaa159,0,.33,z,2.5,.12,.33);
 for(const x of [-1.23,1.23]){
  part(h,'box',deep,x,.51,0,.13,.23,3.1);
  part(h,'drum',orange,x,.74,1.15,.39,.53);
  part(h,'drum',ivory,x,.92,1.15,.4,.17)
 }
 part(h,'box',deep,0,.66,-.25,1.39,.54,.93);
 part(h,'cliff',teal,0,1.27,.22,.88,.88);
 part(h,'orb',0x38252e,0,1.94,.14,.8,.8,.8);
 part(h,'drum',orange,0,2.08,.14,1.09,.13);
 part(h,'float',0xf98328,0,2.14,.14,.81,.53,.81);
 part(h,'box',ivory,0,1.63,.16,.79,.15,.73);
 const scarf=part(h,'box',0xff5433,.29,1.61,.8,.24,.083,1.2);
 for(const sign of [-1,1])part(h,'drum',teal,sign*.42,1.19,-.22,.26,.78).rotation.x=1.34;
 for(let k of [-1,0,1])part(h,'orb',ivory,k*.54,.47,1.42,.19,.17,.19);
 const tanks=[-1,0,1].map(k=>part(h,'orb',teal,k*.54,.66,1.42,.31,.32,.31,true));
 const ribbons=Array.from({length:7},(_,i)=>part(h,'box',i%3===0?ivory:orange,0,.85,0,.16,.09,.34));
 const balloon=new T.Mesh(geo.float,new T.MeshPhongMaterial({color:0x56edff,opacity:.28,transparent:true,shininess:110,depthWrite:false}));
 h.add(balloon);balloon.position.y=1.4;
 const wakeRing=part(h,'ring',foam,0,.15,0,1,1,1,true);wakeRing.rotation.x=Math.PI/2;
 const gulls=Array.from({length:9},()=>{
  const a=group();
  const wings=[-1,1].map(k=>{const w=group(a);part(w,'gem',ivory,k*.63,0,0,1.73,.15,.61);return w});
  return {a,wings}
 });
 function draw(t){
  const dist=s.dist;
  if(lastSky!==s.realm){lastSky=s.realm;horizon(lastSky)}
  world.fog.density=.011+s.fog*.019;
  const flow=dist*.97+t*1.25;
  for(let j=0;j<pos.count;j++)pos.setY(j,wave(pos.getX(j),pos.getZ(j)-65,flow));
  pos.needsUpdate=true;
  let j=0;
  for(const [x,d,size,angle] of flecks){
   const z=10-((d-dist%80+80)%80),y=wave(x,z,flow)+.05;
   stamp(glints,j,x,y,z,size,.031,.085,-angle);
   if(j<170){
    const u=(9-z)*.32+x*.18;
    stamp(shine,j,u,wave(u,z,flow)+.13,z,size*1.8,.035,.1,angle*.3)
   }j++
  }
  for(const {g,offset} of islands)g.position.z=18-(offset-dist%140+140)%140;
  for(let i=0;i<4;i++){
   const q=gates[i],p=row(s.nr+i);
   q.a.position.z=dist-p.z;
   q.lo.position.x=lane(p,p.low);q.hi.position.x=lane(p,p.high);q.rock.position.x=lane(p,p.block);
   q.coin.rotation.y=t*2;q.pearl.position.y=1.15+.17*Math.sin(t*4);
   q.gold.material=mat(p.treasure?0xff9557:0xffcf44,true);q.coin.scale.y=p.treasure?2.72:1.95;
   q.beam.visible=i===0&&p.z-dist>5
  }
  for(let i=0;i<gulls.length;i++){
   const {a,wings}=gulls[i];a.position.set(-22+((t*4+i*1.7)%44),5+.8*Math.sin(i+t),-22-Math.abs(i-4)*2.37);
   a.rotation.y=-1.17;wings[0].rotation.z=Math.sin(t*5+i)*.56;wings[1].rotation.z=-wings[0].rotation.z
  }
  const bob=wave(s.x,0,flow);
  boat.position.set(s.x,s.y+.37+bob,0);disc.position.set(s.x,bob+.034,0);
  h.rotation.z=-s.v*.029+(s.quiet?0:.045*Math.sin(3*t));h.rotation.x=s.quiet?0:s.vy*.024+.04*Math.sin(t*4.2);
  scarf.rotation.y=.18+.33*Math.sin(t*7);
  tanks.forEach((v,i)=>v.material=mat(i<s.oxygen?0x71fff0:0x153953,true));
  ribbons.forEach((v,i)=>{
   v.position.set(-1.17+Math.sin(t*5-i*.81)*i*.055+s.wind*.028*i,1.11+.05*i+.08*Math.cos(t*6-i*.53),1.13+i*.25);
   v.rotation.y=Math.sin(t*4-i*.81)*.37
  });
  balloon.visible=s.charge>.05||s.y>0;balloon.scale.setScalar(s.y>0?4.56:1+s.charge*3.65);
  wakeRing.visible=s.held;wakeRing.scale.setScalar(1.6+s.charge*.6);
  for(let i=0;i<112;i++){
   const u=(i/112+t*1.63)%1,sign=i%2?1:-1;
   let x=s.x+sign*(1+u*(1.2+Math.sin(i)*.8))-s.v*u*.17;
   stamp(spray,i,x,.12+.72*Math.sin(u*3.14)*(.45+Math.abs(Math.sin(i))),.25+u*4.8,(1-u)*.5,.16,(1-u)*.72)
  }
  spray.visible=s.y<.47;
  for(const a of instances)a.instanceMatrix.needsUpdate=true;
  cam.position.set(s.x*.74,6.95+(s.quiet?0:s.y*.3),10.7);cam.lookAt(s.x*.48,1.25,-10);
  r.render(world,cam)
 }
 return {draw,canvas,dispose(){instances.forEach(a=>a.dispose());tex.dispose();plane.dispose();sea.material.dispose();balloon.material.dispose();Object.values(geo).forEach(a=>a.dispose());mats.forEach(m=>m.dispose());r.dispose();canvas.remove()}}
}
