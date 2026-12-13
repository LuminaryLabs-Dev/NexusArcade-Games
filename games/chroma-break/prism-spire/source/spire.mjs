export function spire(T,root,game){
 const {s,cfg}=game;
 const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 ren.setSize(1280,720,false);ren.autoClear=false;
 const canvas=ren.domElement;canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;touch-action:none;background:#080a1f';root.replaceChildren(canvas);
 const world=new T.Scene(),cam=new T.PerspectiveCamera(34,16/9,.1,170);
 cam.position.set(0,2.9,23);cam.lookAt(0,.12,0);
 const pi=Math.PI,arc=pi/6;
 const geo={tube:new T.CylinderGeometry(1,1,1,48),box:new T.BoxGeometry(),ring:new T.TorusGeometry(1,.029,6,72),orb:new T.SphereGeometry(.5,16,10),crystal:new T.OctahedronGeometry(.5),plane:new T.PlaneGeometry()};
 const mats=new Map(),textures=[];
 function group(p=world,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 function part(p,k,m,x,y,z,w,h=w,d=w){
  if(typeof m==='string'){
   if(!mats.has(m))mats.set(m,m[0]==='!'?new T.MeshBasicMaterial({color:m.slice(1)}):new T.MeshStandardMaterial({color:m,roughness:.29,metalness:.42}));
   m=mats.get(m)
  }
  const o=new T.Mesh(geo[k],m);p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o
 }
 function tex(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;const a=c.getContext('2d');
  paint?.(a);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;textures.push(map);return map
 }
 function skin(map,alpha=false){
  const m=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha});mats.set(map,m);return m
 }
 let seed=246;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sky=tex(1920,1080,a=>{
  const grad=a.createLinearGradient(0,0,0,1080);
  for(const [off,c] of [[0,'#080921'],[.32,'#281655'],[.6,'#ae4488'],[.76,'#ff906f'],[1,'#211246']])grad.addColorStop(off,c);
  a.fillStyle=grad;a.fillRect(0,0,1920,1080);
  for(let i=0;i<710;i++){a.globalAlpha=rand();a.fillStyle='#fff';a.fillRect(rand()*1920,rand()*570,1.6,1.6)}
  a.globalAlpha=1;
  const light=a.createRadialGradient(1510,372,40,1510,372,340);
  light.addColorStop(0,'#ff708f');light.addColorStop(1,'#fb367000');a.fillStyle=light;a.fillRect(1100,0,820,745);
  for(let y=-158;y<=158;y+=7){
   const w=Math.sqrt(158**2-y**2);a.fillStyle=y<-26?'#fff4c4':y<42?'#ffc680':'#ff8183';a.fillRect(1510-w,375+y,w*2,y<0?8:4)
  }
  for(let i=0;i<4;i++)for(let x=-50;x<1920;){
   const w=12+rand()*65,y=425+i*115+rand()*186,h=1080-y;
   a.fillStyle=['#6b3474','#3d286e','#201e53','#0f1035'][i];a.fillRect(x,y,w,h);
   a.fillRect(x+w*.4,y-15,w*.26,16);
   if(rand()<.5){a.fillRect(x+w*.5,y-70,2,62);a.fillStyle='#ff7fbc';a.fillRect(x+w*.5-1,y-71,4,4)}
   for(let k=6;k<w-4;k+=8)for(let b=12;b<h;b+=10)if(rand()<.15){a.fillStyle=rand()<.5?'#ef79986b':'#6ef4ff70';a.fillRect(x+k,y+b,4,3)}
   x+=w+rand()*14
  }
 });
 world.background=sky;
 world.add(new T.HemisphereLight(0xffe6ff,0x8daaff,1.65));
 for(const [x,y,z,c] of [[5,6,6,0xffcab8],[-3,2,5,0x82edff],[-1,0,-6,0xff56df]]){
  const l=new T.DirectionalLight(c,2.6);l.position.set(x,y,z);world.add(l)
 }
 const city=group();
 for(let i=0;i<42;i++){
  const x=(i%2?1:-1)*(5+rand()*20),z=-3-rand()*16,y=-8+rand()*8;
  const w=.85+rand()*1.7;
  part(city,'box','#111336',x,y-8,z,w,16,w);
  part(city,'box',i%3?'!#6d64e9':'!#f35da4',x,y,z,w+.02,.08,w+.02);
  for(let j=0;j<12;j++)if(rand()<.59)part(city,'box',j%2?'!#5e74a9':'!#703c91',x,y-.4-j*.42,z+w*.505,w*.77,.11,.035)
 }
 function pack(p){
  const map=new Map();p.updateMatrixWorld(true);
  p.traverse(o=>{if(!o.isMesh)return;const id=o.material.uuid+o.geometry.uuid;if(!map.has(id))map.set(id,[]);map.get(id).push(o)});
  const inv=p.matrixWorld.clone().invert();p.clear();
  for(const list of map.values()){
   const b=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((o,i)=>b.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv)));p.add(b)
  }
 }
 pack(city);
 function hoop(p,y,r,c){const o=part(p,'ring',c,0,y,0,r);o.rotation.x=pi/2;return o}
 const chassis=group();
 part(chassis,'tube','#10152c',0,1.4,0,2.69,7.7,2.69);
 for(let i=0;i<12;i++){
  const lane=group(chassis);lane.rotation.y=i*arc;
  part(lane,'box','#1a2543',0,1.38,2.68,1.35,7.92,.14);
  part(lane,'box','!#474978',.664,1.38,2.75,.022,7.95,.05);
  for(let j=0;j<8;j++)part(lane,'box','!#3e4567',0,4.48-j*.97,2.77,.09,.09,.02).rotation.z=.785
 }
 for(const y of [5.22,-2.96,-5.22]){
  part(chassis,'tube','#3b445f',0,y,0,3.47,.31,3.47);
  part(chassis,'tube','#161b31',0,y-.2,0,3.36,.18,3.36);
  hoop(chassis,y-.08,3.5,y===-2.96?'!#ff496f':'!#76fcff');
  hoop(chassis,y+.15,3.47,'!#975cff');
  for(let i=0;i<36;i++){
   const a=tau(i/36);
   part(chassis,'box','!#ffe3c0',Math.sin(a)*3.485,y+.017,Math.cos(a)*3.485,.14,.052,.04).rotation.y=a
  }
 }
 function tau(v){return v*2*pi}
 for(let j=0;j<14;j++)part(chassis,'tube',j%2?'#263855':'#595177',0,-3.3-j*.124,0,1.44,.11,1.44);
 for(let i=0;i<8;i++)hoop(chassis,4.95-i*.97,2.83,'!#425582');
 pack(chassis);
 const tint=cfg.palette;
 function glyph(a,x,y,k,size,c){
  a.fillStyle=c;a.textAlign='center';a.textBaseline='middle';a.font='900 '+size+'px Arial';a.fillText(cfg.symbols[k],x,y)
 }
 const lenses=tint.map((c,k)=>skin(tex(256,144,a=>{
  const grad=a.createLinearGradient(0,0,0,144);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.09,c);grad.addColorStop(.5,c);grad.addColorStop(1,'#101232');
  a.fillStyle='#0b0d28';a.fillRect(0,0,256,144);
  a.fillStyle=grad;a.beginPath();a.roundRect(3,3,250,138,24);a.fill();
  a.fillStyle='#15112855';a.beginPath();a.roundRect(13,13,230,118,16);a.fill();
  a.fillStyle=c;a.beginPath();a.roundRect(16,16,224,112,15);a.fill();
  a.fillStyle='#ffffff50';a.beginPath();a.moveTo(20,21);a.lineTo(168,21);a.lineTo(119,55);a.lineTo(20,73);a.closePath();a.fill();
  glyph(a,128,77,k,88,'#18162c');
  for(const x of [35,221]){a.fillStyle='#ffffffca';a.fillRect(x,63,3,19)}
 })));
 function jewel(p){
  const o=group(p);
  part(o,'box','#323d63',0,0,0,1.53,.927,.42);
  part(o,'plane',lenses[0],0,0,.214,1.535,.924,1);
  return o
 }
 const drum=group();
 const slots=Array.from({length:12},(_,x)=>{
  const col=group(drum);col.rotation.y=x*arc;
  return Array.from({length:9},(_,y)=>{const o=jewel(col);o.position.set(0,4.48-.97*y,3.045);return o})
 });
 // Shared transparent overlays keep the jewel faces and their symbols intact.
 const rim=skin(tex(320,192,a=>{
  a.shadowColor='#72fffc';a.shadowBlur=16;
  a.strokeStyle='#edffff';a.lineWidth=7;
  a.beginPath();a.roundRect(23,15,274,162,24);a.stroke();a.stroke()
 }),true);
 const ghosts=tint.map((c,k)=>skin(tex(256,144,a=>{
  a.beginPath();a.roundRect(7,7,242,130,21);
  a.fillStyle=c+'70';a.fill();
  a.strokeStyle=c;a.lineWidth=6;a.setLineDash([17,10]);a.stroke();
  glyph(a,128,77,k,83,'#ffffff')
 }),true));
 const outlines=slots.map(col=>col.map(o=>part(o,'plane',rim,0,0,.232,1.78,1.08,1)));
 const guide=group(drum),cursor=jewel(world);
 const landing=part(guide,'plane',ghosts[0],0,0,3.36,1.535,.924,1);
 const landingRim=part(guide,'plane',rim,0,0,3.38,1.78,1.08,1);
 landingRim.renderOrder=1;
 cursor.position.set(0,-4.04,3.12);
 const launchPad=group();
 part(launchPad,'box','#192448',0,-4.73,3,2.28,.25,1.11);
 part(launchPad,'box','!#eafbff',0,-4.58,3.48,2.14,.085,.1);
 for(const i of [-1,1]){
  part(launchPad,'box','#926ba3',i*1.06,-4.19,3,.25,.86,.91).rotation.z=-i*.3;
  part(guide,'box','!#93ffff',i*.845,0,3.49,.028,.94,.04)
 }
 const trail=Array.from({length:15},(_,j)=>part(guide,'box','!#faf6ff',0,-.6-.42*j,3.47,.055,.15,.02));
 const ball=jewel(drum),orbs=Array.from({length:10},()=>part(drum,'crystal','!#fff5c8',0,0,0,.62,.9,.62));
 const sparks=Array.from({length:130},(_,i)=>part(drum,'crystal','!'+tint[i%4],0,0,0,.22));
 const halo=hoop(world,-2.96,3.555,'!#ff3169');
 const ortho=new T.OrthographicCamera(-640,640,360,-360,.01,8);ortho.position.z=1;
 const layer=new T.Scene(),map=tex(1280,720),a=map.image.getContext('2d');
 map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 part(layer,'plane',skin(map,true),0,0,0,1280,720,1);
 function box(x,y,w,h,c,r=13){
  a.fillStyle=c;a.beginPath();a.roundRect(x,y,w,h,r);a.fill()
 }
 function text(x,y,v,size,c='#f1f7ff',spacing=1){
  a.textAlign='left';a.textBaseline='middle';a.fillStyle=c;a.font='800 '+size+'px system-ui';a.letterSpacing=spacing+'px';a.fillText(v,x,y);a.letterSpacing='0px'
 }
 let last='',angle=0,old=0;
 function draw(t){
  const run=s.mode==='run',dt=Math.max(0,Math.min(.12,t-old));old=t;
  angle=s.mode==='title'&&!s.quiet?t*.64:s.quiet||Math.abs(angle+s.turn*arc)>7?-s.turn*arc:angle+(-s.turn*arc-angle)*(1-Math.exp(-dt*21));
  drum.rotation.y=chassis.rotation.y=angle;
  const len=s.grid[s.lane].length;
  const aiming=run&&!s.ball;
  const predicted=game.predict(s.lane,s.curr),hint=predicted.length;
  const clearing=aiming&&(s.over||hint>=3);
  const marked=new Set();
  if(clearing){
   if(s.over){
    for(let y=0;y<=len;y++)marked.add(s.lane+12*y)
   }else for(const [x,y] of predicted)marked.add(x+12*y)
  }
  rim.opacity=s.quiet?1:.91+.09*Math.cos(t*5);
  slots.forEach((col,x)=>col.forEach((o,y)=>{
   const c=s.grid[x][y];o.visible=c!=null;
   outlines[x][y].visible=o.visible&&marked.has(x+12*y);
   if(o.visible){o.children[1].material=lenses[c];o.position.z=x===s.lane&&run?3.145:3.045}
  }));
  guide.visible=aiming;guide.rotation.y=s.lane*arc;guide.position.y=4.48-.97*len;
  landing.material=ghosts[s.curr];landingRim.visible=clearing;
  trail.forEach(o=>{o.visible=o.position.y+guide.position.y> -3.38});
  halo.visible=s.hit>0||s.heat<2.5&&Math.cos(t*10)>.1;
  cursor.children[1].material=lenses[s.curr];cursor.visible=!s.ball;cursor.position.y=-4.026+(s.quiet?0:.06*Math.sin(t*4));
  ball.visible=!!s.ball;
  if(s.ball){
   const b=s.ball,y=4.48-.97*s.grid[b.x].length;
   ball.rotation.y=arc*b.x;ball.position.set(3.21*Math.sin(b.x*arc),-4.03+(y+4.03)*b.t/b.span,3.21*Math.cos(b.x*arc));
   ball.children[1].material=lenses[b.c]
  }
  orbs.forEach((o,i)=>{
   const d=s.drops[i];o.visible=!!d;
   if(!d)return;
   const u=d.x*arc;o.position.set(3.84*Math.sin(u),-4.2+7.2*d.life/d.span,3.84*Math.cos(u));o.rotation.y=t*7
  });
  sparks.forEach((o,i)=>{
   const p=s.pops[Math.floor(i/4)];o.visible=!!p;if(!p)return;
   const k=i%4,l=1-p.life/.59,u=p.x*arc+.29*l*Math.sin(i*17),d=3.39+l*(s.quiet?.34:1.52);
   o.position.set(Math.sin(u)*d,4.48-.97*p.y+l*(k-1)*1.5-l*l*1.9,Math.cos(u)*d);
   o.material=mats.get('!'+tint[p.c]);o.scale.setScalar(.43*(1-l));o.rotation.z=l*4+i
  });
  const stamp=[s.mode,aiming,s.turn,s.curr,s.next,s.over,s.score,s.power,s.grid.map(c=>c.join('')).join('.'),s.chain,Math.ceil(s.heat),s.hit>0,s.drops.map(d=>d.x+'-'+Math.floor(d.life*7))].join('/');
  if(last!==stamp){
   last=stamp;a.clearRect(0,0,1280,720);
   if(run){
    box(48,135,300,407,'#0d102bec',23);box(48,135,7,407,'#45dce9',6);
    text(82,177,'RING VIEW',19,'#a3f9ff',4);
    text(82,211,'All 12 lanes',25);
    for(let x=0;x<12;x++)for(let j=0;j<8;j++){
     const c=s.grid[x][j],px=80+20*x,py=249+j*23;
     box(px,py,17,19,c==null?'#292e51':tint[c],4);
     if(c!=null)glyph(a,px+8.5,py+10,c,13,'#101225')
     if(marked.has(x+12*j)){
      a.strokeStyle='#dbffff';a.lineWidth=2;a.strokeRect(px+1,py+1,15,17);
      if(c==null)glyph(a,px+8.5,py+10,s.curr,13,tint[s.curr])
     }
    }
    a.lineWidth=2;a.strokeStyle='#fff';a.strokeRect(79+20*s.lane,244,19,189);
    for(const d of s.drops)glyph(a,88+20*d.x,255+172*(1-d.life/d.span),0,21,'#fff');
    text(81,462,'LANE  '+String(1+s.lane).padStart(2,'0'),18,'#fefbce',2);
    text(81,504,'Next ring   '+Math.ceil(s.heat)+'s',23,s.heat<3?'#ff8696':'#ddf1ff');
    box(935,135,296,407,'#0d102bec',23);box(1224,135,7,407,'#ff699e',6);
    text(968,178,'PRISM  /  '+(s.chain||0)+'×',19,'#ffa2c9',3);
    for(let i=0;i<2;i++){
     const c=i?s.next:s.curr,x=968+122*i;
     text(x,224,i?'HOLD':'NOW',17,'#bdc8eb',2);
     box(x,246,106,72,tint[c]);glyph(a,x+53,282,c,49,'#1a1632')
    }
    text(968,354,s.over?'PURGE ARMED':hint>=3?'Match  '+hint:'Link  '+hint,25,hint>=3?'#54faff':'#fff');
    text(968,399,'CHARGE   '+s.power+'/12',16,'#e1dffd',2);
    for(let i=0;i<12;i++)box(968+i*19,424,15,21,i<s.power?'#fed375':'#37345b',4);
    text(968,489,s.power===12?'↓  Arm purge':'↑  Swap colors',20,s.power===12?'#ffdb83':'#abfbfc');
    if(s.hit)box(0,0,1280,720,'#ff205739',0)
   }
   map.needsUpdate=true
  }
  ren.clear();ren.render(world,cam);ren.clearDepth();ren.render(layer,ortho)
 }
 return {canvas,draw,dispose(){for(const m of mats.values())m.dispose();for(const g of Object.values(geo))g.dispose();for(const t of textures)t.dispose();city.traverse(o=>o.isInstancedMesh&&o.dispose());chassis.traverse(o=>o.isInstancedMesh&&o.dispose());ren.dispose();canvas.remove()}}
}
