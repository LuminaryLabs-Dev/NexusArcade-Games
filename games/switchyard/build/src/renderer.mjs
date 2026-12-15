import { Mesh, View, project } from './geometry.mjs';
import { STATIONS } from './constants.mjs';

const INK='#142e37',RIM='#496066',CREAM='#fff2ca',GOLD='#f7ba53',ICE='#a7f0e1',GREEN='#6de7a6',HOT='#fc7052';
const routeColors={AMBER:'#ffc253',CYAN:'#57d6ff',MAGENTA:'#ff81b4',LIME:'#c7ee62'};
const signs=Object.values(STATIONS);
function landscape(m,sim){
 let seed=377;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)];
 const shadow=(x,y,w,d,z=-3)=>m.box(x+13,y+11,z,w+9,d+12,.3,'#426d58');
 m.box(530,350,-85,3000,2400,20,'#236378');
 for(let i=0;i<740;i++)m.box(rand()*2100-500,rand()*1600-400,-64,8+rand()*65,1+rand()*4,0,pick(['#28778a','#448a98','#4b97a9']));
 // Slate sea wall, stacked meadow and a pale gravel embankment.
 m.box(536,350,-64,1154,738,26,'#354d57');
 m.box(536,350,-38,1144,732,21,'#947654');
 m.box(536,350,-17,1148,736,12,'#759167');
 m.box(530,350,-5,1134,724,1,'#6d956b');
 for(let i=0;i<440;i++){
  const x=rand()*1125-32,y=rand()*715;
  m.box(x,y,-3.9,3+rand()*35,2+rand()*10,0,pick(['#789e70','#749665','#638b65','#82a66d']),.04*rand());
 }
 const pine=(x,y,h)=>{
  m.round(x+8,y+6,-3.4,h*.36,0,'#477557',7);
  m.box(x,y,-4,4,4,h*.47,'#72563e');
  const color=pick(['#176359','#34795d','#236553','#408355','#23564d']);
  m.round(x,y,h*.15,h*.26,h*.58,color,7,0);
  m.round(x,y,h*.39,h*.203,h*.59,pick([color,'#4a935d','#338265']),7,0);
 };
 const house=(x,y,w,h,roof)=>{
  const d=w*.72;shadow(x,y,w,d);
  m.box(x,y,-3,w,d,h,'#f1cf97');m.box(x,y,0,w+3,d+2,5,'#a3825e');
  m.box(x,y,h-4,w+8,d+8,5,roof);
  for(let t=0;t<3;t++)m.box(x,y,h+1+t*4,w+6-t*6,d+1-t*7,4,roof);
  m.box(x-w*.22,y-2,h+8,8,9,13,'#62544c');
  for(const side of [-1,1])m.box(x+side*w*.27,y+d/2,7,8,2,10,'#315360');
  m.box(x,y+d/2,0,9,3,17,'#59422f');
 };
 // Keep sightlines clear through the throat and across the two signal boxes.
 for(let i=0;i<65;i++){
  let x=rand()*1100,y=rand()*60-52;if(x<800&&x>285)y-=58;
  pine(x,y,36+rand()*60);
 }
 for(const [x,y,r,n] of [[10,122,49,5],[95,421,49,6],[435,591,44,6],[796,364,36,5],[589,566,46,7],[648,134,29,4],[918,496,20,3],[12,630,40,4]]){
  for(let i=0;i<n;i++)pine(x+(rand()-.5)*r*2,y+(rand()-.5)*r,29+rand()*38);
 }
 for(const [x,y,w,h,c] of [[85,53,62,33,'#d36340'],[151,58,49,30,'#b64b32'],[174,347,66,42,'#ca5c38'],[247,359,48,32,'#315664'],[990,360,63,37,'#b65439'],[928,361,42,26,'#405263'],[496,582,54,35,'#de6c44'],[901,9,63,37,'#c25b43'],[972,8,52,33,'#a2492e']])house(x,y,w,h,c);
 // Lighthouse on an offshore basalt outcrop.
 for(const [x,y] of [[-106,442],[1196,259],[-133,27],[1240,650]]){
  m.round(x,y,-66,68,28,'#425d64',8,54);m.round(x,y,-38,54,16,'#687771',8,50);
  for(let i=0;i<4;i++)m.round(x,y,-23+23*i,24-i*2,23,i%2?'#ea714d':CREAM,10,22-i*2);
  m.round(x,y,69,25,5,INK);m.round(x,y,74,14,17,'#ffe58e');m.round(x,y,91,21,17,'#bb4933',9,0);
 }
 // Piers and tie plates are separate from the working tracks.
 for(let x=-34;x<1110;x+=48){
  for(const y of [-18,720]){m.box(x,y,-57,10,13,58,'#705038');m.box(x,y,-3,46,9,3,'#bb9061')}
 }
 for(const station of signs){
  const {x,y,id}=station;
  m.box(x+6,y,-3,101,73,6,'#b7ae86');
  for(let i=-1;i<=1;i++)m.box(x+18+i*30,y,3,25,42,15,'#ecc895');
  m.box(x+21,y,18,100,50,5,routeColors[id]);m.box(x+18,y,23,96,33,6,routeColors[id]);
  m.box(x+9,y+16,29,53,3,4,CREAM);
 }
 for(const [key,path] of Object.entries(sim.topology.paths)){
  if(key==='S_BRIDGE')continue;
  track(m,path,false)
 }
 track(m,sim.topology.getPath('S_BRIDGE'),true);
 // Dispatch desk on a timber apron, sloped toward the player.
 for(let i=0;i<43;i++)m.box(37+24*i,684,-30,23,104,32,'#8e6545');
 m.box(548,683,0,1032,86,18,INK);m.box(548,683,18,1026,80,5,'#405860');
 for(const x of [98,392,710,1004]){
  m.box(x,26,-4,11,11,72,INK);
 }
}
function track(m,path,high){
 const n=Math.ceil(path.length/14),get=d=>path.getPointAt(Math.min(path.length,d));
 for(let i=0;i<n;i++){
  const a=get(i*path.length/n),b=get((i+1)*path.length/n);
  const angle=Math.atan2(b.y-a.y,b.x-a.x);
  const end=(p,j,z)=>[p.x-Math.sin(angle)*j,p.y+Math.cos(angle)*j,(p.z||0)+z];
  const beam=(j,z,w,h,c)=>m.beam(end(a,j,z),end(b,j,z),w,h,c);
  if(high){
   if(i%5===2&&a.z>18&&Math.abs(a.y-360)>45){
    m.box(a.x,a.y,-4,18,21,a.z-3,'#819594',angle);
    m.box(a.x,a.y,a.z-12,25,40,6,'#b0a483',angle);
   }
   if(a.z>16){
    const off=a.z*.31;m.beam([a.x+off,a.y+off,-3.1],[b.x+b.z*.31,b.y+b.z*.31,-3.1],42,0,'#486e5a');
   }
   beam(0,-7,37,7,'#245d67');
   for(const j of [-18,18]){
    beam(j,-5,4,10,'#c95837');beam(j,5,4,1.5,'#f4a64f');
    if(i%3===0)m.box(...end(a,j,5),3,3,7,CREAM);
   }
  }else{beam(0,-3.8,37,2,'#9e936e');beam(0,-2,28,2,'#56635b')}
  m.box(a.x,a.y,a.z||0,6,29,2,high?'#834b38':'#594737',angle);
  for(const j of [-8,8]){beam(j,1,4,2,'#263c42');beam(j,3,2,1,high?'#ffdd98':'#cedade')}
 }
}
function engine(m,p,c,locomotive,turbo){
 const {x,y,angle:a}=p,z=p.z||0;
 const box=(dx,dy,dz,w,d,h,color)=>m.box(x+Math.cos(a)*dx-Math.sin(a)*dy,y+Math.sin(a)*dx+Math.cos(a)*dy,z+dz,w,d,h,color,a);
 box(0,0,4,35,20,6,'#243640');box(0,0,10,36,20,12,c);
 for(const j of [-1,1])for(const k of [-1,1])box(k*11,j*10,4,7,4,7,INK);
 if(locomotive){
  box(-8,0,21,17,19,10,INK);box(-8,0,25,18,20,4,'#a9eff5');box(-8,0,31,21,24,4,CREAM);
  box(9,0,22,7,8,8,INK);box(9,0,30,10,10,3,'#3b5362');box(19,0,13,4,10,5,turbo?GOLD:CREAM);
 }else{box(0,0,22,37,22,3,'#f4d09d');box(0,0,25,29,16,3,c)}
}
export class YardView {
 constructor(canvas,sim){
  this.canvas=canvas;this.sim=sim;this.view=new View(canvas);this.mesh=new Mesh();
  this.targets=[];this.anchors={};this.facing=0;this.settings=false;this.cabinet=false;
  this.load();
 }
 load(){const m=new Mesh();landscape(m,this.sim);this.view.upload(0,m)}
 restore(){this.view=new View(this.canvas);this.load();this.resize()}
 dispose(){this.view.dispose()}
 resize(){
  const c=this.canvas,r=c.getBoundingClientRect(),density=Math.min(devicePixelRatio,1.75,2048/Math.max(1,r.width));
  c.width=Math.max(1,Math.round(r.width*density));c.height=Math.max(1,Math.round(r.height*density));
  this.camera();
 }
 camera(){
  const aspect=this.canvas.width/this.canvas.height,span=Math.max(1370,aspect*(this.cabinet?815:730));
  this.lens=[2/span,2*aspect/span,Math.cos(this.facing),Math.sin(this.facing)];
 }
 projection(x,y,z){return project(this.lens,x,y,z)}
 locate(id,x,y,z,w,h,action){
  const [u,v]=this.projection(x,y,z);
  const rect={id,x,y,z,u,v,w:w*this.lens[0]/2,h:h*this.lens[1]/2};
  this.anchors[id]=rect;
  if(action)this.targets.push({...rect,action});
 }
 pick(clientX,clientY){
  const r=this.canvas.getBoundingClientRect(),u=(clientX-r.left)/r.width,v=(clientY-r.top)/r.height;
  return this.targets.filter(p=>Math.abs(p.u-u)<=Math.max(p.w*.54,15/r.width)&&Math.abs(p.v-v)<=Math.max(p.h*.56,15/r.height))
   .sort((a,b)=>Math.hypot(a.u-u,a.v-v)-Math.hypot(b.u-u,b.v-v))[0];
 }
 label(id,value,x,y,z,w,h,c=CREAM){this.view.label(this.mesh,id,value,x,y,z,w,h,c)}
 plaque(id,x,y,z,w,h,face,border,action){
  this.mesh.plate(x,y,z,w,h,face,border);this.locate(id,x,y,z,w,h,action);
 }
 pole(x,y,z){this.mesh.box(x,y,0,6,7,z,INK)}
 render(){
  const s=this.sim,m=this.mesh;m.clear();this.targets.length=0;this.anchors={};this.camera();
  const play=s.state==='PLAYING'||s.state==='TUTORIAL';
  // Harbour traffic follows the world clock without moving the player camera.
  const ferryX=s.reducedMotion?640:40+(s.waveTimer*17)%980;
  for(const [dx,dy,sz] of [[0,0,1],[195,20,.72]]){
   m.box(ferryX+dx,855+dy,-64,83*sz,27*sz,12,'#913f35');
   m.box(ferryX+dx,855+dy,-52,80*sz,27*sz,6,CREAM);
   m.box(ferryX+dx-6,855+dy,-46,40*sz,20*sz,15,INK);
   m.box(ferryX+dx-6,855+dy,-31,43*sz,22*sz,3,GOLD);
  }
  this.routes(s,m,play);
  if(play&&!this.settings){
   this.board(s,m,play);
   this.desk(s,m,play);
  }
  if(!play||this.settings){this.targets.length=0;this.menu(s,m)}
  this.view.upload(1,m);this.view.draw(this.lens);
 }
 routes(s,m,play){
  const tap=id=>()=>document.getElementById('btn-'+id).click();
  for(const [i,st] of signs.entries()){
   const c=routeColors[st.id],x=st.x+7,y=st.y+7,z=62;
   this.pole(x,y,z-6);this.plaque(st.id,x,y,z,121,39,INK,c);
   this.label('st'+i,st.symbol+' '+st.label,x,y,z,108,25,c);
  }
  const high=s.bridgeArmed||s.trains.some(t=>t.viaBridge&&t.stage==='BRANCH_1');
  const selected=['A_'+(s.switchA.state?'LOWER':'UPPER'),'B_'+(s.switchB.state?'CYAN':'AMBER'),'C_'+(s.switchC.state?'LIME':'MAGENTA')];
  if(high)selected.push('S_BRIDGE');
  for(const key of selected){
   const path=s.topology.getPath(key);
   for(let d=12;d<path.length;d+=23){
    const p=path.getPointAt(d);m.box(p.x,p.y,(p.z||0)+4.2,13,5,1.6,key==='S_BRIDGE'?GOLD:'#8affdd',p.angle);
   }
  }
  if(!play){
   engine(m,{x:171,y:190,z:0,angle:0},routeColors.CYAN,true,false);
   engine(m,{x:126,y:190,z:0,angle:0},routeColors.CYAN,false,false);
   engine(m,{x:129,y:530,z:0,angle:0},routeColors.AMBER,true,false);
   engine(m,{x:84,y:530,z:0,angle:0},routeColors.AMBER,false,false);
   return;
  }
  for(const [i,sw] of [s.switchA,s.switchB,s.switchC].entries()){
   const id='ABC'[i],x=sw.x,y=sw.y,dir=sw.state?1:-1;
   const c=sw.locked?HOT:GREEN,action=tap('sw-'+id.toLowerCase());
   m.round(x,y,4,18,6,INK);m.box(x,y,10,25,7,3,c,dir*.35);
   const bx=x+(i?2:43),by=y+(i===0?85:i===1?-33:77);
   this.pole(bx,by,30);
   this.plaque('switch'+id,bx,by,34,sw.locked?103:66,39,INK,c,action);
   this.label('lever'+i,id+' '+(sw.locked?'LOCK':dir>0?'↘':'↗'),bx,by,34,sw.locked?93:51,26,c);
   this.locate('point'+id,x,y,9,56,49,action);
  }
  for(const [i,sig] of [s.signalN,s.signalS].entries()){
   const y=i?530:190,x=222,c=sig.isGreen?GREEN:HOT;
   m.box(x,y-21,0,7,7,45,INK);m.round(x,y-21,45,12,8,c);
   this.plaque('signal'+i,150,y+(i?57:70),21,109,34,INK,c,tap(i?'sig-s':'sig-n'));
   this.label('sg'+i,(i?'S':'N')+'  '+(sig.isGreen?'GO':'HOLD'),150,y+(i?57:70),21,94,23,c);
  }
  this.pole(357,598,55);
  this.plaque('bridge',357,598,55,151,35,INK,high?GOLD:CREAM,()=>s.ui.armBridge());
  this.label('bridgeName',s.bridgeArmed?'S → B  ARMED':high?'HIGH LINE':'S → B   +150',357,598,55,137,22,high?GOLD:CREAM);
  s.trains.forEach((t,i)=>{
   if(t.isRemoved)return;
   const dest=t.destination,c=routeColors[dest.id],{x,y,z=0}=t.locoPos;
   engine(m,t.carPos,c,false,t.isTurbo);engine(m,t.locoPos,c,true,t.isTurbo);
   if(!s.reducedMotion&&!t.isBraking){
    for(let j=0;j<3;j++){
     const f=(s.waveTimer*1.4+j/3)%1;
     m.round(x-15-28*f,y+9,z+32+f*18,2+f*5,4,t.isTurbo?GOLD:'#e2e6ce',6);
    }
   }
   const tag=t.isBraking?'II ':t.isTurbo?'» ':'';
   this.plaque('train'+i,x,y,z+61,tag?65:41,36,INK,c,()=>s.ui.handleWorldClick(x,y));
   this.label('car'+i,tag+dest.symbol,x,y,z+61,tag?58:34,28,c);
   this.locate('loco'+i,x,y,z+13,54,44,()=>s.ui.handleWorldClick(x,y));
  });
  for(const [i,f] of s.floatingScores.slice(-4).entries()){
   if(!f.text)continue;
   const x=Math.max(60,Math.min(1010,f.x)),z=86+(1-f.life)*36;
   this.plaque('pay'+i,x,f.y,z,151,27,INK,GOLD);
   this.label('amount'+i,f.text,x,f.y,z,142,22,GOLD);
  }
  for(const p of s.particles)if(p.color?.startsWith('#'))m.round(p.x,p.y,9,p.r||2,3,p.color.slice(0,7),5);
 }
 board(s,m,play){
  const x=524,y=102,z=128;
  for(const k of [117,938])m.box(k,89,0,11,14,110,INK);
  this.plaque('timetable',x,y,z,936,92,INK,'#ae8960');
  const row=(id,t,dx,dy,w,h,c)=>this.label(id,t,x+dx,y+dy*.729,z-dy*.685,w,h,c);
  const line=(dx)=>m.plane(x+dx,y,z,2,77,'#486267',2);
  if(s.state==='TUTORIAL'){
   row('guide','SIGNAL SCHOOL  /  '+s.tutorialStep+' OF 4',-42,-19,810,24,GOLD);
   row('lesson',s.ui.tutText.textContent,-42,14,800,27,CREAM);
   this.plaque('skip',970,y,z+5,80,42,INK,CREAM,()=>document.getElementById('btn-skip-tut').click());
   this.label('skipText','EXIT',970,y,z+5,70,21);return;
  }
  line(-252);line(234);
  row('wave',s.isEndless?'ENDLESS '+s.currentWave:'SHIFT  '+(s.currentWave||1)+' / 10',-367,-19,197,23,GOLD);
  row('score',String(s.score||0).padStart(5,'0')+'  •  ×'+(s.streak||0),-367,14,194,32,CREAM);
  const list=s.spawnSchedule||[];
  // Resolve in train identity order. A bridge or a held train can reverse two arrivals.
  const next=list.filter(stop=>!stop.spawned||s.trains.some(t=>t.id===stop.id&&!t.isRemoved&&!t.isDelivering&&!t.isCrashed)).slice(0,6);
  const ord=s.opening?.name?.toUpperCase()||'DISPATCH';
  row('order',play?ord+'    /    '+(s.waveDeliveredCount||0)+' OF '+list.length+' SAFE':'PORT ALDER    /    SIGNAL BOX 07',-6,-25,446,23,ICE);
  if(play&&next.length){
   for(const [i,stop] of next.entries()){
    const dx=-185+i*72,dy=14,c=routeColors[stop.destination.id];
    m.plane(x+dx,y+dy*.729,z-dy*.685,66,40,i===0?'#486669':'#203b45',2);
    row('next'+i,stop.entrance+' '+stop.destination.symbol,dx,dy,57,26,c);
   }
  }else row('network',play?'LINE CLEAR':'NORTH   •   SOUTH   •   HIGH LINE',-6,14,435,26,CREAM);
  const contract=s.express,priority=s.priority;
  const extra=priority?.status==='pending'?priority.first.destination.symbol+' → '+priority.second.destination.symbol+' PAIR':contract?contract.station.symbol+' EXPRESS '+(contract.delivered===contract.required?'✓':'+'+contract.reward):'EXPRESS +200';
  row('lives','♥'.repeat(Math.max(0,s.lives??3))+'   '+(s.bridgeDelivered||0)+' HIGH',358,-19,213,23,HOT);
  row('contract',extra,358,15,211,25,GOLD);
 }
 desk(s,m,play){
  const button=id=>()=>document.getElementById('btn-'+id).click();
  const defs=[
   ['sig-n','1   NORTH',s.signalN.isGreen?'GO':'HOLD',s.signalN.isGreen?GREEN:HOT],
   ['sig-s','2   SOUTH',s.signalS.isGreen?'GO':'HOLD',s.signalS.isGreen?GREEN:HOT],
   ...[s.switchA,s.switchB,s.switchC].map((sw,i)=>['sw-'+'abc'[i],'SWITCH  '+'ABC'[i],sw.locked?'LOCK':sw.branches[sw.state],sw.locked?HOT:ICE]),
   ['bridge',this.cabinet?'B TWICE':'F   BRIDGE',s.bridgeArmed?'ARMED':'S → B',GOLD,()=>s.ui.armBridge()],
   ['emergency-brake','E   BRAKE',s.trains.some(t=>t.isBraking)?'RELEASE':'STOP',HOT],
   ['turbo-whistle','W   TURBO','BOOST',GOLD]
  ];
  for(const [i,[id,title,sub,c,fn]] of defs.entries()){
   const x=121+i*121,y=679,z=44;
   this.plaque('desk-'+id,x,y,z,110,62,INK,RIM,fn??button(id));
   this.label('key'+i,this.cabinet?['A NORTH','B SOUTH','← A','↑ B','→ C','B TWICE','Y BRAKE','↓ TURBO'][i]:title,x,y-10,z+11,99,18,CREAM);
   this.label('pos'+i,sub,x,y+9,z-10,99,21,c);
  }
  for(const [i,[id,txt,action]] of [
   ['pause','II',button('pause')],['view','VIEW',()=>this.turn()],['mute',s.audio.muted?'OFF':'SND',button('mute')]
  ].entries()){
   if(this.cabinet)continue; const x=38,y=281+i*72,z=45;this.pole(x,y,z-7);
   this.plaque(id,x,y,z,76,39,INK,RIM,action);
   this.label(id+'text',txt,x,y,z,67,22,CREAM);
  }
 }
 turn(){this.facing=this.facing===0?-.115:this.facing<0?.115:0;this.camera()}
 menu(s,m){
  const stage=s.state,settings=this.settings;
  const title=stage==='TITLE',loss=stage==='GAME_OVER',win=stage==='VICTORY',pause=stage==='PAUSED';
  const head=settings?'OPTIONS':title?'SWITCHYARD':loss?'SHIFT ENDED':pause?'INTERMISSION':win?'NETWORK COMPLETE':'WAVE CLEAR';
  const data=s.storage.memoryData;
  const y=670,z=365,x=550;
  for(const dx of [-226,226])m.box(x+dx,y-139,-2,16,18,z-12,INK);
  this.plaque('stationSign',x,y,z,582,378,INK,'#c7985a');
  for(const j of [-1,1])for(const k of [-1,1])m.plane(x+274*j,y+125*k,z-117*k,7,7,GOLD,5);
  const row=(id,t,dy,w,h,c=CREAM)=>this.label(id,t,x,y+dy*.729,z-dy*.685,w,h,c);
  if(this.cabinet){
   row('headTag','P O R T    A L D E R',-150,470,26,ICE);
   row('journey',title?'Match train symbols to station signs.':s.score+' pts  /  '+s.waveDeliveredCount+' safe',-108,520,25);
   row('cabHint','Double-tap B for the South viaduct',111,520,25,CREAM);
   row('cabHigh','Over A to B   +150     /     Y twice pauses',149,496,23,GOLD);return;
  }
  row('headTag','◆    PORT  ALDER    /    RAILWAY    ◆',-151,509,21,ICE);
  row('title',head,-96,529,title?65:48,CREAM);
  let sub=title?'Match train symbols to station signs.':loss?'Retry on '+s.nextOpening.name+'   •   Hold B for matching stops.':pause?'The yard is paused.':s.waveDeliveredCount+' safe   •   '+s.bridgeDelivered+' by bridge   •   '+s.score+' pts';
  let note=title?'A selects a line. B and C select a station.':loss?s.score+' pts   /   '+s.waveDeliveredCount+' safe   /   '+s.lives+' lives':pause?'Restart keeps the current timetable.':s.ui.expressSummary();
  let actions=title?[['Start shift','play-standard'],['Learn','start-tutorial'],['Settings','open-settings']]:
    pause?[['Resume','resume'],['Restart wave','restart-current'],['Settings','pause-settings'],['Depot','quit-title']]:
    loss?[['Retry shift','retry-run'],['Depot','go-title']]:
    win?[['Endless','vic-endless'],['Depot','vic-title']]:[['Next wave','next-wave']];
  if(title&&data.endlessUnlocked)actions.push(['Endless','play-endless']);
  if(settings){
   sub='Volume  '+Math.round(s.audio.volume*100)+'%';note=s.reducedMotion?'Reduced motion':'Full motion';
   actions=[['Back','close-settings'],[s.audio.muted?'Unmute':'Mute','toggle-mute-switch'],['Volume','volume'],['Motion','toggle-reduced-motion']];
  }
  row('sub',sub,-37,533,26);row('note',note,-5,528,22,ICE);
  row('best',title?'F   •   South over A to B   +150     /     BEST '+data.bestScore:settings?'Tap volume to cycle levels':'HIGH LINE    /    South → B   +150',151,519,19,GOLD);
  actions.forEach(([caption,id],i)=>{
   const primary=i===0,n=actions.length-1,w=primary?432:512/n-11,dx=primary?0:((i-1)-(n-1)/2)*(w+11),dy=primary?48:106;
   const X=x+dx,Y=y+dy*.729+6,Z=z-dy*.685+6;
   const action=()=>{
    if(id==='volume'){
     const v=document.getElementById('slider-volume');v.value=(Math.round(s.audio.volume*4)+1)%5*25;v.dispatchEvent(new Event('input'));return;
    }
    const el=document.getElementById(id.startsWith('toggle-')?id:'btn-'+id);
    el?.click();
   };
   this.plaque(id,X,Y,Z,w,primary?49:39,(this.menuIndex||0)===i?GOLD:'#24444b',primary?'#ffdb8b':RIM,action);
   this.label('menu'+i,caption.toUpperCase(),X,Y,Z,w-14,primary?29:20,(this.menuIndex||0)===i?INK:CREAM);
  });
 }
}
