
globalThis.CARGO_EMBEDDED=JSON.parse(globalThis.CARGO_MEDIA_PARTS.join(""));delete globalThis.CARGO_MEDIA_PARTS;
const core=(()=>{
// Cargo Crush: original game-owned deterministic mechanics. All times in seconds.
const W=1040,H=680,ACTIVE=300,LEASE=120,WALL=420,CONTRACT=420;
const DOCK=Object.freeze({x:120,y:553,r:79});
const BRANCHES=Object.freeze([
 {name:'CUTTER',color:'#ffb561',tiers:[{name:'Arc teeth',cost:35,desc:'Damage +12; faster cuts'},{name:'Plasma edge',cost:90,minBanked:140,desc:'Damage +18; heat relief'}]},
 {name:'HAULER',color:'#62e6df',tiers:[{name:'Flux field',cost:35,desc:'Collect farther; hold +6'},{name:'Twin hopper',cost:90,minBanked:140,desc:'Hold +10; unload faster'}]},
 {name:'RIG',color:'#b3b8ff',tiers:[{name:'Servo drive',cost:35,desc:'Drive faster; armor +25'},{name:'Ceramic hull',cost:90,minBanked:140,desc:'Half hazard damage'}]}
]);
const TYPES=Object.freeze({standard:{hp:54,units:5,color:'#ffc16c',name:'STANDARD'},armored:{hp:108,units:10,color:'#70d9ff',name:'ARMORED'},volatile:{hp:80,units:13,color:'#ff8c81',name:'VOLATILE'}});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const EPS=1e-7;
function rnd(s){let x=s.rng>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
const slots=[];for(let j=0;j<4;j++)for(let i=0;i<5;i++)slots.push({x:310+i*150,y:102+j*155});
function stats(s){const [c,h,r]=s.upgrades;return {damage:27+(c>=1?12:0)+(c>=2?18:0),rate:c>=1?.17:.22,heat:c>=2?9:15,cap:12+(h>=1?6:0)+(h>=2?10:0),magnet:h>=1?66:36,unload:h>=2?26:14,speed:r>=1?230:190,maxHull:r>=1?125:100,shield:r>=2?.5:1};}
function makeState(seed=20412){return {mode:'title',settingsFrom:'title',active:0,wall:0,pauseLeft:LEASE,seed:seed>>>0||1,rng:seed>>>0||1,run:0,player:{x:DOCK.x,y:DOCK.y,angle:0,vx:0,vy:0,hull:100,heat:0,cargo:0,overheated:false,disabled:0,cooldown:0,invuln:0},upgrades:[0,0,0],banked:0,credits:0,score:0,lost:0,broken:0,hits:0,delivs:0,choices:0,crates:[],drops:[],strikes:[],events:[],nextCrate:1,nextStrike:18,id:0,bankProgress:0,bankBatch:0,notice:'',noticeUntil:0,finalAlert:false,settings:{muted:false,reduced:false},best:0};}
function say(s,message){s.notice=message;s.noticeUntil=s.active+2.4;}
function event(s,type,detail={}){s.events.push({type,t:s.active,...detail});if(s.events.length>64)s.events.shift();}
function takeEvents(s){return s.events.splice(0);}
function start(s,seed=s.seed){const a=makeState(seed);a.settings={...s.settings};a.best=s.best;a.run=s.run+1;a.mode='play';for(let i=0;i<12;i++)spawnCrate(a);say(a,'SHIFT STARTED · CUT, COLLECT, DELIVER');event(a,'start');return a;}
function command(s,action){switch(action){case 'play':case 'restart':return start(s,s.seed);case 'title':return {...makeState(s.seed),settings:{...s.settings},best:s.best,run:s.run};case 'pause':if(s.mode==='play'&&s.pauseLeft>EPS){s.mode='pause';event(s,'pause');}return s;case 'resume':if(s.mode==='pause'||(s.mode==='settings'&&s.settingsFrom==='pause')){s.mode='play';event(s,'resume');}return s;case 'settings':if(['title','pause'].includes(s.mode)){s.settingsFrom=s.mode;s.mode='settings';}return s;case 'back':if(s.mode==='settings')s.mode=s.settingsFrom;return s;case 'mute':s.settings.muted=!s.settings.muted;return s;case 'motion':s.settings.reduced=!s.settings.reduced;return s;default:return s;}}
function upgrade(s,b){if(s.mode!=='play'||!Number.isInteger(b)||b<0||b>=BRANCHES.length||s.choices>=4||s.upgrades[b]>=2)return false;const t=BRANCHES[b].tiers[s.upgrades[b]];if(s.credits<t.cost||s.banked<(t.minBanked??0))return false;s.credits-=t.cost;s.upgrades[b]++;s.choices++;if(b===2&&s.upgrades[b]===1)s.player.hull=Math.min(stats(s).maxHull,s.player.hull+25);say(s,t.name.toUpperCase()+' ONLINE');event(s,'upgrade',{branch:b,tier:s.upgrades[b]});return true;}
function spawnCrate(s){const free=slots.filter(p=>dist(p,s.player)>64&&!s.crates.some(c=>dist(c,p)<105&&c.state!=='gone')&&!s.drops.some(d=>dist(d,p)<90&&d.units>0));if(!free.length)return false;const p=free[Math.floor(rnd(s)*free.length)];const a=rnd(s);let type=a<.53?'standard':a<.82?'armored':'volatile';if(s.active>240&&a>.50)type=a<.76?'armored':'volatile';const t=TYPES[type];s.crates.push({id:++s.id,x:p.x,y:p.y,type,hp:t.hp,maxHp:t.hp,state:'intact',age:0,paid:false,flash:0});return true;}
function nearestTarget(s,aimX,aimY,auto=false){const p=s.player;const valid=s.crates.filter(c=>c.state==='intact'&&dist(c,p)<=218);if(!valid.length)return null;if(auto)return valid.reduce((a,b)=>dist(a,p)<=dist(b,p)?a:b);let a={x:aimX,y:aimY};if(!Number.isFinite(a.x)||!Number.isFinite(a.y))return null;const c=valid.reduce((x,y)=>dist(x,a)<=dist(y,a)?x:y);return dist(c,a)<=55?c:null;}
function fire(s,c,k){const p=s.player;if(!c||p.disabled||p.overheated||p.cooldown>EPS)return;p.cooldown=k.rate;p.heat=Math.min(100,p.heat+k.heat);if(p.heat>=99)p.overheated=true;c.hp=Math.max(0,c.hp-k.damage);c.flash=.11;event(s,'impact',{x:c.x,y:c.y,fromX:p.x,fromY:p.y,id:c.id});if(c.hp<=0){c.state='breaking';c.age=0;s.broken++;event(s,'ruptureStart',{id:c.id,x:c.x,y:c.y});}}
function harm(s,n){const p=s.player;if(p.disabled>0||p.invuln>0||dist(p,DOCK)<DOCK.r)return;p.hull-=n*stats(s).shield;p.invuln=.6;s.hits++;event(s,'hit',{x:p.x,y:p.y});if(p.hull<=0){const loss=Math.ceil(p.cargo/2);s.lost+=loss;p.cargo-=loss;p.hull=0;p.disabled=2.5;event(s,'disabled');say(s,`RIG DISABLED · ${loss} CARGO LOST`);}}
function hazard(s,x,y,r,delay,type){s.strikes.push({id:++s.id,x,y,r,remaining:delay,delay,age:0,hit:false,type});event(s,'warning',{x,y,hazardType:type});}
function finish(s){s.active=ACTIVE;s.wall=Math.min(WALL,s.wall);s.mode='results';s.best=Math.max(s.best,s.score);s.bankBatch=0;event(s,'finish');}
function activeStep(s,dt,input){const p=s.player,k=stats(s);s.active=Math.min(ACTIVE,s.active+dt);s.wall=Math.min(WALL,s.wall+dt);
 if(!s.finalAlert&&s.active>=240-EPS){s.finalAlert=true;say(s,'FINAL MINUTE · 50% DELIVERY BONUS');event(s,'final');}
 p.cooldown=Math.max(0,p.cooldown-dt);p.invuln=Math.max(0,p.invuln-dt);p.heat=Math.max(0,p.heat-dt*(p.overheated?37:23));if(p.overheated&&p.heat<=28)p.overheated=false;
 if(p.disabled>0){p.disabled=Math.max(0,p.disabled-dt);p.vx=p.vy=0;if(p.disabled<=EPS){p.disabled=0;p.x=DOCK.x;p.y=DOCK.y;p.hull=k.maxHull;p.invuln=2;say(s,'RECOVERY RIG ONLINE');}}else{
  let dx=Number.isFinite(input.x)?clamp(input.x,-1,1):0,dy=Number.isFinite(input.y)?clamp(input.y,-1,1):0;let m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}const speed=k.speed*(1-.20*p.cargo/k.cap);const t=1-Math.exp(-dt*12);p.vx+=(dx*speed-p.vx)*t;p.vy+=(dy*speed-p.vy)*t;
  const old={x:p.x,y:p.y};p.x=clamp(p.x+p.vx*dt,30,W-30);p.y=clamp(p.y+p.vy*dt,30,H-30);
  for(const c of s.crates){if(c.state!=='intact')continue;const ax=p.x-c.x,ay=p.y-c.y,d=Math.hypot(ax,ay);if(d<43){if(d>EPS){p.x=clamp(c.x+ax/d*43,30,W-30);p.y=clamp(c.y+ay/d*43,30,H-30);}else{p.x=old.x;p.y=old.y;}}}
  const target=nearestTarget(s,input.aimX,input.aimY,!!input.auto);if(input.fire&&target){p.angle=Math.atan2(target.y-p.y,target.x-p.x);fire(s,target,k);}else if(Number.isFinite(input.aimX)&&Number.isFinite(input.aimY)&&input.pointer){p.angle=Math.atan2(input.aimY-p.y,input.aimX-p.x);}else if(m>.1)p.angle=Math.atan2(dy,dx);
 }
 for(const c of s.crates){c.flash=Math.max(0,c.flash-dt);if(c.state==='breaking'||c.state==='destroyed'){c.age+=dt;if(!c.paid&&c.age>=1.125){c.paid=true;s.drops.push({id:++s.id,x:c.x,y:c.y,units:TYPES[c.type].units,type:c.type,age:0});event(s,'break',{x:c.x,y:c.y,id:c.id,units:TYPES[c.type].units});if(c.type==='volatile')hazard(s,c.x,c.y,94,1.25,'volatile');}if(c.age>=3)c.state='destroyed';if(c.age>7)c.state='gone';}}
 s.crates=s.crates.filter(c=>c.state!=='gone');
 for(const d of s.drops){d.age+=dt;if(p.disabled<=0&&dist(p,d)<=k.magnet&&p.cargo<k.cap){const n=Math.min(d.units,k.cap-p.cargo);p.cargo+=n;d.units-=n;if(n>0){event(s,'collect',{x:d.x,y:d.y,units:n});say(s,`+${n} CARGO · ${p.cargo}/${k.cap} HOLD`);}}}s.drops=s.drops.filter(d=>d.units>0&&d.age<36);
 if(p.disabled<=0&&dist(p,DOCK)<=DOCK.r){p.hull=Math.min(k.maxHull,p.hull+dt*17);if(p.cargo>0){s.bankProgress+=dt*k.unload;let n=Math.min(p.cargo,Math.floor(s.bankProgress+EPS));if(n>0){s.bankProgress-=n;p.cargo-=n;s.banked+=n;s.credits+=n;s.bankBatch+=n;s.score+=n*(s.active>=240?15:10);event(s,'deposit',{units:n});if(p.cargo===0){s.delivs++;say(s,`DELIVERY +${s.bankBatch} · ${s.banked} BANKED`);s.bankBatch=0;s.bankProgress=0;event(s,'delivery');}}}else{s.bankProgress=0;s.bankBatch=0;}}else{s.bankProgress=0;if(s.bankBatch>0){s.delivs++;s.bankBatch=0;}}
 if(s.active>=s.nextCrate){s.nextCrate=s.active+(s.active>=240?1.4:2.25);if(s.crates.filter(c=>c.state==='intact').length<(s.active>=240?14:12))spawnCrate(s);}
 if(s.active>=s.nextStrike){s.nextStrike=s.active+(s.active>=240?3.8:s.active>=120?5.5:8.0);if(p.disabled<=0){const lead=.55;const x=clamp(p.x+p.vx*lead,45,W-45),y=clamp(p.y+p.vy*lead,45,H-45);if(dist({x,y},DOCK)>DOCK.r+60){hazard(s,x,y,s.active>=240?88:72,s.active>=240?1.15:1.55,'security');if(s.active>=240&&rnd(s)<.75){const side=rnd(s)<.5?-1:1;const a=Math.atan2(p.vy,p.vx)+side*Math.PI/2;const q={x:clamp(x+Math.cos(a)*132,45,W-45),y:clamp(y+Math.sin(a)*132,45,H-45)};if(dist(q,DOCK)>DOCK.r+60)hazard(s,q.x,q.y,70,1.55,'security');}}}}
 for(const h of s.strikes){if(h.remaining>0){h.remaining=Math.max(0,h.remaining-dt);if(h.remaining<=EPS&&!h.hit){h.remaining=0;h.hit=true;event(s,'strike',{x:h.x,y:h.y,hazardType:h.type});if(dist(h,p)<=h.r)harm(s,h.type==='volatile'?42:29);}}else h.age+=dt;}s.strikes=s.strikes.filter(h=>h.age<.65);
 if(s.active>=ACTIVE-EPS||s.wall>=WALL-EPS)finish(s);
}
// Advance monotonic session time. A pause consumes its remaining lease even during backgrounding.
// Physics is subdivided; large gaps never produce a giant movement/collision step.
function advance(s,elapsed,input={}){let remain=Number.isFinite(elapsed)?Math.max(0,elapsed):0;if(!['play','pause','settings'].includes(s.mode)||s.mode==='settings'&&s.settingsFrom==='title')return s;remain=Math.min(remain,WALL-s.wall);while(remain>EPS&&s.mode!=='results'){
 if(s.mode==='pause'||s.mode==='settings'){const d=Math.min(remain,s.pauseLeft,WALL-s.wall);s.wall+=d;s.pauseLeft=Math.max(0,s.pauseLeft-d);remain-=d;if(s.pauseLeft<=EPS){s.pauseLeft=0;s.mode='play';event(s,'resume');say(s,'PAUSE LEASE EXPIRED');}else break;}
 if(s.mode==='play'&&remain>EPS){const d=Math.min(remain,1/60,ACTIVE-s.active,WALL-s.wall);if(d<=EPS){finish(s);break;}activeStep(s,d,input);remain-=d;}
 }return s;}
const resultRank=s=>s.banked>=600?'FOREMAN':s.banked>=CONTRACT?'SHIFT LEAD':s.banked>=180?'OPERATOR':'TRAINEE';
const timeText=t=>`${Math.floor(Math.max(0,Math.ceil(t))/60)}:${String(Math.ceil(Math.max(0,t))%60).padStart(2,'0')}`;

return {W,H,CONTRACT,DOCK,BRANCHES,TYPES,stats,makeState,takeEvents,start,command,upgrade,nearestTarget,advance,resultRank,timeText};
})();
const effects=(()=>{
// Authored, renderer-independent particle recipe. +Y up, metres, seconds.
// No engine integration, resource allocation, or gameplay/reward side effects.
const presets=Object.freeze({
 impact:Object.freeze({dust:8,sparks:10,duration:.42,audio:'impact.wav'}),
 break:Object.freeze({dust:18,sparks:24,duration:1.25,audio:'break.wav'})
});
function random(seed){let x=seed>>>0;return ()=>{x=(1664525*x+1013904223)>>>0;return x/4294967296}}
function spawnEffect(kind, origin=[0,.55,0], seed=7012){
 const p=presets[kind]; if(!p||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite)||!Number.isInteger(seed))throw new TypeError('Invalid effect inputs');
 const rng=random(seed), items=[];
 for(const type of ['dust','sparks'])for(let i=0;i<p[type];i++){
  const spark=type==='sparks',theta=rng()*Math.PI*2,speed=spark?1.8+rng()*2.7:.22+rng()*.72;
  items.push({type,origin:origin.slice(),delay:rng()*(spark?.045:.13),life:spark?.14+rng()*.38:.45+rng()*.65,velocity:[Math.cos(theta)*speed,spark?.7+rng()*2.4:.25+rng()*.45,Math.sin(theta)*speed],size:spark?.008+rng()*.012:.07+rng()*.09,color:spark?[1,.58,.15]:[.75,.65,.48]});
 }return items;
}
function sampleParticle(p,time){
 const t=time-p.delay;if(t<0||t>=p.life)return null;const u=t/p.life,s=p.type==='sparks',drag=s?1:1/(1+t*1.6),g=s?7.8:.20;
 return {position:[p.origin[0]+p.velocity[0]*t*drag,Math.max(.012,p.origin[1]+p.velocity[1]*t-.5*g*t*t),p.origin[2]+p.velocity[2]*t*drag],size:p.size*(s?1-u*.4:1+u*1.8),opacity:(s?1:.46)*(1-u)**(s?1.8:2),color:p.color};
}

return {presets,spawnEffect,sampleParticle};
})();
const menuLayout=(()=>{
const MENU_LAYOUT = {"width":1600,"height":1000,"screen":[[161.84362,335.47956],[766.59741,327.64477],[767.93056,664.42317],[188.54797,688.26288]],"consoleDepth":7.718143939971924,"cargoDepth":11.082857131958008,"backgroundDepth":14.997536659240723,"cargoBounds":[1110.74305,387.164,1404.83437,614.46589],"consoleBounds":[101.55734,280.27922,818.88285,930.10513],"scannerTop":[[1154.93565,415.72636],[1387.91904,416.89032]],"scannerBottom":[[1147.20201,597.66793],[1375.04902,599.65923]],"scannerOrigin":[1249.65858,331.60508],"nativeCamera":{"location":[-0.2199999988079071,-10.449999809265137,3.5],"target":[-0.5899999737739563,0.20000000298023224,1.3799999952316284],"lens":37.0}};

return {MENU_LAYOUT};
})();
const menuModule=(()=>{
const {MENU_LAYOUT}=menuLayout;
const L=MENU_LAYOUT;
// The menu is a perspective-projected in-world terminal on a native Blender set.
// Camera translation/dolly use calibrated depth planes; not an unrestricted 3D orbit.
const W=1440,H=900,TW=960,TH=580,F=L.width*L.nativeCamera.lens/36;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const isSpatialMenu=s=>s.mode==='title'||(s.mode==='settings'&&s.settingsFrom==='title');
function createMenu(){return {time:0,lookX:0,lookY:0,targetX:0,targetY:0,focus:'play',hover:null,page:'home',scan:0,scanComplete:false,launch:0,launching:false,ready:false,frame:null,texture:null,textureKey:'',projectedTexture:null,projectedKey:''};}
function resetMenu(m){Object.assign(m,createMenu(),{texture:m.texture});}
function menuPointer(m,x,y){m.targetX=clamp(x/W*2-1,-1,1);m.targetY=clamp(y/H*2-1,-1,1);}
function menuLeave(m){m.targetX=0;m.targetY=0;m.hover=null;}
function stepMenu(m,s,dt){if(!isSpatialMenu(s))return false;const d=clamp(Number.isFinite(dt)?dt:0,0,.1);m.time+=d;const ease=1-Math.exp(-d*6);m.lookX=lerp(m.lookX,s.settings.reduced?0:m.targetX,ease);m.lookY=lerp(m.lookY,s.settings.reduced?0:m.targetY,ease);if(m.page==='inspect'&&!m.scanComplete){m.scan=Math.min(1,m.scan+d/2.8);if(m.scan>=1-1e-8){m.scan=1;m.scanComplete=true;}}
 if(m.launching){m.launch=s.settings.reduced?1:Math.min(1,m.launch+d/.72);if(m.launch>=1-1e-8){m.launch=1;m.launching=false;m.ready=true;return true;}}return false;}
function menuAction(m,s,id){if(!isSpatialMenu(s))return false;if(m.launching)return true;if(id==='inspect'||id==='scanAgain'){m.page='inspect';m.scan=0;m.scanComplete=false;m.focus='menuHome';return true;}if(id==='menuHome'){m.page='home';m.focus='play';return true;}if(id==='play'){if(s.settings.reduced)return false;m.launch=0;m.launching=true;m.ready=false;return true;}return false;}
function menuOptions(s,m=createMenu()){if(!isSpatialMenu(s)||m.launching)return [];const b=(id,label,y)=>({id,label,x:58,y,w:844,h:83});if(s.mode==='settings')return [b('mute',`Sound  /  ${s.settings.muted?'OFF':'ON'}`,210),b('motion',`Reduced motion  /  ${s.settings.reduced?'ON':'OFF'}`,298),b('back','Return to console',386)];if(m.page==='inspect')return [b('scanAgain',m.scanComplete?'Scan again':'Restart scan',298),b('menuHome','Return to console',386)];return [b('play','Start shift',210),b('inspect','Inspect cargo',298),b('settings','Settings',386)];}
function menuNavigate(m,s,dir){const b=menuOptions(s,m);if(!b.length)return;let i=b.findIndex(x=>x.id===m.focus);m.focus=b[(i<0?(dir>0?0:b.length-1):(i+dir+b.length)%b.length)].id;}
function menuSelected(m,s){const b=menuOptions(s,m);return (b.find(x=>x.id===m.focus)??b[0])?.id??null;}
function plane(depth,m,s){const reduced=!!s.settings.reduced;const idleX=reduced?0:Math.sin(m.time*.45)*.016,idleY=reduced?0:Math.sin(m.time*.63)*.011;const x=(reduced?0:m.lookX*.190)+idleX,y=(reduced?0:m.lookY*.100)+idleY;const smooth=m.launch*m.launch*(3-2*m.launch);const dolly=reduced?0:smooth*1.8;
 const z=depth/(depth-dolly),scale=W/L.width*1.065*z;
 // Camera advances into the control terminal before handing control to the game.
 const shiftX=-(x-.54*smooth)*F/(depth-dolly)*W/L.width;
 const shiftY=-y*F/(depth-dolly)*W/L.width;
 return {scale,dx:W/2-L.width*scale/2+shiftX,dy:H/2-L.height*scale/2+shiftY};}
function project(t,p){return [p[0]*t.scale+t.dx,p[1]*t.scale+t.dy];}
function mapQuad(q){const [a,b,c,d]=q;const dx1=b[0]-c[0],dx2=d[0]-c[0],dx3=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],dy3=a[1]-b[1]+c[1]-d[1];const den=dx1*dy2-dx2*dy1;const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den;const A=b[0]-a[0]+g*b[0],B=d[0]-a[0]+h*d[0],C=a[0],D=b[1]-a[1]+g*b[1],E=d[1]-a[1]+h*d[1],F=a[1];return {forward(u,v){const z=g*u+h*v+1;return [(A*u+B*v+C)/z,(D*u+E*v+F)/z];},inverse(x,y){const aa=A-x*g,bb=B-x*h,dd=D-y*g,ee=E-y*h,det=aa*ee-bb*dd;return [((x-C)*ee-bb*(y-F))/det,(aa*(y-F)-(x-C)*dd)/det];}};}
function menuGeometry(m,s){const back=plane(L.backgroundDepth,m,s),cargo=plane(L.cargoDepth,m,s),console=plane(L.consoleDepth,m,s),q=L.screen.map(p=>project(console,p));return {back,cargo,console,q,map:mapQuad(q),bounds:[project(cargo,L.cargoBounds.slice(0,2)),project(cargo,L.cargoBounds.slice(2))]};}
function spatialButtonAt(s,m,x,y){if(m.launching)return null;const g=m.frame??menuGeometry(m,s);const [u,v]=g.map.inverse(x,y);if(Number.isFinite(u)&&Number.isFinite(v)&&u>=0&&u<=1&&v>=0&&v<=1){const X=u*TW,Y=v*TH;return menuOptions(s,m).find(b=>X>=b.x&&X<=b.x+b.w&&Y>=b.y&&Y<=b.y+b.h)?.id??null;}const [a,b]=g.bounds;if(s.mode==='title'&&m.page==='home'&&x>a[0]&&x<b[0]&&y>a[1]&&y<b[1])return 'inspect';return null;}
function menuButtonCenter(s,m,id){const b=menuOptions(s,m).find(x=>x.id===id);if(!b)return null;return menuGeometry(m,s).map.forward((b.x+b.w/2)/TW,(b.y+b.h/2)/TH);}
function line(c,x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
function text(c,str,x,y,size,color,weight=500,align='left',font='monospace'){c.font=`${weight} ${size}px ${font}`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);}
function offscreen(c,w=TW,h=TH){if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);if(typeof document!=='undefined'){const el=document.createElement('canvas');el.width=w;el.height=h;return el;}return new c.canvas.constructor(w,h);}
function drawTexture(c,m,s){const active=m.hover??m.focus,key=[s.mode,m.page,s.settings.muted,s.settings.reduced,active,m.scanComplete,Math.floor(m.scan*100),m.launching].join('|');if(!m.texture){m.texture=offscreen(c);m.textureKey='';}if(key===m.textureKey)return m.texture;m.textureKey=key;const p=m.texture.getContext('2d');p.fillStyle='#081712';p.fillRect(0,0,TW,TH);const g=p.createLinearGradient(0,0,TW,TH);g.addColorStop(0,'#142d21');g.addColorStop(.5,'#0b2017');g.addColorStop(1,'#06150f');p.fillStyle=g;p.fillRect(0,0,TW,TH);
 // Phosphor glass, a restrained machine interface and a single action hierarchy.
 p.strokeStyle='#517c60';p.lineWidth=3;p.strokeRect(18,18,TW-36,TH-36);line(p,58,76,902,76,'#55795c',2);
 text(p,'SECTOR 07  /  INTAKE D-01',58,49,23,'#b4cdb1',700);text(p,'ONLINE',901,49,23,'#9cecae',700,'right');
 let heading='CARGO CRUSH',sub='Reclamation shift  •  05:00';if(s.mode==='settings'){heading='SETTINGS';sub='Operator preferences';}else if(m.page==='inspect'){heading='MC-12';sub=m.scanComplete?'Inspection complete  /  Ready':'Optical scan in progress';}if(m.launching){heading='SHIFT ACTIVE';sub='Releasing rover  /  D-01';}
 text(p,heading,58,130,62,'#d6ead3',800,'left','Arial, sans-serif');text(p,sub,60,180,26,'#9dbba1',600);
 if(m.page==='inspect'&&s.mode==='title'&&!m.launching){p.fillStyle='#263b2c';p.fillRect(58,225,844,20);p.fillStyle='#9ddd9d';p.fillRect(58,225,844*m.scan,20);text(p,`${Math.round(m.scan*100)}%   ${m.scanComplete?'NO DAMAGE DETECTED':'CHECKING ARMOR & SEALS'}`,60,271,24,'#bbd8bb',700);}
 for(const b of menuOptions(s,m)){const on=b.id===active;if(on){p.fillStyle='#bcdbb5';p.fillRect(b.x,b.y+8,b.w,b.h-16);}line(p,b.x,b.y+b.h,b.x+b.w,b.y+b.h,'#4b6c50',1.8);text(p,on?'›':' ',b.x+18,b.y+b.h/2,42,on?'#142a1b':'#a0c5a6',900);text(p,b.label,b.x+65,b.y+b.h/2,37,on?'#15291b':'#c7e0c5',700,'left','Arial, sans-serif');if(b.id==='play')text(p,'ENTER',b.x+b.w-26,b.y+b.h/2,21,on?'#33503a':'#8ba993',700,'right');}
 if(m.launching){p.fillStyle='#a0cb9d';p.fillRect(58,282,844*Math.max(.12,m.launch),16);text(p,'OPENING LOADING BAY',60,343,26,'#badfba',700);}
 line(p,58,510,902,510,'#55795c',2);text(p,m.launching?'PLEASE STAND BY':m.page==='inspect'?'MC-12  /  INTACT':s.mode==='settings'?'↑ ↓  SELECT   /   ENTER  CONFIRM':'↑ ↓  SELECT    /    ENTER  CONFIRM',58,544,21,'#94b39a',600);text(p,'LUMINARY',902,544,21,'#94b39a',700,'right');
 // Fine glass scanlines are part of the display, not overlaid across the warehouse.
 return m.texture;}
// Narrow horizontal strips approximate the native projective surface with sub-pixel
// error. Overlap the strip source crops to avoid antialiased triangle seams.
function projectTexture(c,img,g){c.save();c.beginPath();g.q.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.clip();c.fillStyle='#0b2017';c.fillRect(0,0,W,H);const ny=16;for(let j=0;j<ny;j++){const y0=j*TH/ny,y1=(j+1)*TH/ny,h=y1-y0,mid=(y0+y1)/(2*TH),L=g.map.forward(0,mid),R=g.map.forward(1,mid),T=g.map.forward(.5,y0/TH),B=g.map.forward(.5,y1/TH);const ax=(R[0]-L[0])/TW,ay=(R[1]-L[1])/TW,bx=(B[0]-T[0])/h,by=(B[1]-T[1])/h;const sy=Math.max(0,y0-2.5),ey=Math.min(TH,y1+2.5);c.save();c.transform(ax,ay,bx,by,L[0]-bx*h/2,L[1]-by*h/2);c.drawImage(img,0,sy,TW,ey-sy,-2,sy-y0,TW+4,ey-sy);c.restore();}c.restore();}
// Camera changes only translate/scale the calibrated foreground plane. Cache the
// projective screen in native-image coordinates, so each ordinary camera frame
// draws a single texture instead of recomputing the strip projection.
const SCREEN_MIN=[Math.floor(Math.min(...L.screen.map(p=>p[0])))-2,Math.floor(Math.min(...L.screen.map(p=>p[1])))-2];
const SCREEN_W=Math.ceil(Math.max(...L.screen.map(p=>p[0])))-SCREEN_MIN[0]+2,SCREEN_H=Math.ceil(Math.max(...L.screen.map(p=>p[1])))-SCREEN_MIN[1]+2;
const LOCAL_Q=L.screen.map(p=>[p[0]-SCREEN_MIN[0],p[1]-SCREEN_MIN[1]]),LOCAL_SCREEN={q:LOCAL_Q,map:mapQuad(LOCAL_Q)};
function drawProjectedScreen(c,m,s,g){const img=drawTexture(c,m,s);if(!m.projectedTexture){m.projectedTexture=offscreen(c,SCREEN_W,SCREEN_H);m.projectedKey='';}if(m.projectedKey!==m.textureKey){const p=m.projectedTexture.getContext('2d');p.clearRect(0,0,SCREEN_W,SCREEN_H);projectTexture(p,img,LOCAL_SCREEN);m.projectedKey=m.textureKey;}const [x,y]=project(g.console,SCREEN_MIN);c.drawImage(m.projectedTexture,x,y,SCREEN_W*g.console.scale,SCREEN_H*g.console.scale);}
function layer(c,img,t){if(img)c.drawImage(img,t.dx,t.dy,L.width*t.scale,L.height*t.scale);}
function scan(c,m,s,g){if(s.settings.reduced)return;const inspecting=m.page==='inspect';const cycle=(m.time%7.4);let a=inspecting?m.scan:clamp((cycle-4.5)/2.3,0,1);const enabled=inspecting&&!m.scanComplete||(!inspecting&&cycle>4.5&&cycle<6.8);const p=project(g.back,L.scannerOrigin);const left=project(g.cargo,mix(L.scannerTop[0],L.scannerBottom[0],a)),right=project(g.cargo,mix(L.scannerTop[1],L.scannerBottom[1],a));if(enabled){c.save();c.beginPath();c.moveTo(...p);c.lineTo(...left);c.lineTo(...right);c.closePath();const beam=c.createLinearGradient(p[0],p[1],(left[0]+right[0])/2,(left[1]+right[1])/2);beam.addColorStop(0,'rgba(133,245,179,.04)');beam.addColorStop(1,'rgba(128,255,165,.16)');c.fillStyle=beam;c.fill();line(c,...left,...right,'rgba(144,255,177,.9)',2);line(c,...left,...right,'rgba(144,255,177,.22)',8);c.restore();}const glow=c.createRadialGradient(p[0],p[1],1,p[0],p[1],28);glow.addColorStop(0,`rgba(144,255,177,${enabled?.38:.14})`);glow.addColorStop(1,'rgba(144,255,177,0)');c.fillStyle=glow;c.fillRect(p[0]-28,p[1]-28,56,56);}
function renderSpatialMenu(c,s,m,images,view={}){const g=menuGeometry(m,s);m.frame=g;c.fillStyle='#0a100d';c.fillRect(0,0,W,H);layer(c,images['menu-warehouse'],g.back);layer(c,images['menu-cargo'],g.cargo);scan(c,m,s,g);layer(c,images['menu-console'],g.console);drawProjectedScreen(c,m,s,g);
 // Subtle optical falloff; all interactive controls remain inside the physical screen.
 const v=c.createRadialGradient(W*.54,H*.50,300,W*.53,H*.52,870);v.addColorStop(0,'rgba(4,10,8,0)');v.addColorStop(1,'rgba(4,10,8,.32)');c.fillStyle=v;c.fillRect(0,0,W,H);if(m.launching){c.fillStyle=`rgba(5,12,8,${clamp((m.launch-.58)/.42,0,1)})`;c.fillRect(0,0,W,H);}}

return {isSpatialMenu,createMenu,resetMenu,menuPointer,menuLeave,stepMenu,menuAction,menuOptions,menuNavigate,menuSelected,mapQuad,menuGeometry,spatialButtonAt,menuButtonCenter,renderSpatialMenu};
})();
const renderModule=(()=>{
const {isSpatialMenu,createMenu,menuOptions,spatialButtonAt,renderSpatialMenu}=menuModule;
const {W,H,DOCK,CONTRACT,BRANCHES,TYPES,stats,timeText,resultRank,nearestTarget}=core;
const {spawnEffect,sampleParticle}=effects;
const VIEW_W=1440,VIEW_H=900,ARENA={x:28,y:120,w:1040,h:680};
const C={bg:'#171a19',panel:'#222725',line:'#454944',ink:'#f3eee1',muted:'#b1b4a8',dim:'#81877d',amber:'#f3bb65',cyan:'#8ad2bc',red:'#ff785d'};
const P=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rr(c,x,y,w,h,r=8){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}
function box(c,x,y,w,h,fill,stroke,r=8){rr(c,x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
function text(c,s,x,y,size=16,color=C.ink,weight=500,align='left',font='Arial, sans-serif'){c.font=`${weight} ${size}px ${font}`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y);}
function line(c,x,y,X,Y,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=color;c.stroke();}
function circle(c,x,y,r,fill,stroke,lw=1){c.beginPath();c.arc(x,y,r,0,P);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
function ellipse(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,P);c.fillStyle=fill;c.fill();}
function bar(c,x,y,w,h,v,col,back='#25363e'){box(c,x,y,w,h,back,null,2);if(v>0)box(c,x,y,w*clamp(v,0,1),h,col,null,2);}
function stripes(c,x,y,w,h,color='#bd9559',step=20){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();for(let a=-h;a<w+h;a+=step){c.beginPath();c.moveTo(x+a,y+h);c.lineTo(x+a+h,y);c.strokeStyle=color;c.lineWidth=5;c.stroke();}c.restore();}
function label(c,s,x,y,col=C.muted){text(c,s,x,y,12,col,600,'left','Arial, sans-serif');}
function pill(c,s,x,y,w,col=C.cyan){box(c,x,y,w,23,'#202f36',col,4);text(c,s,x+w/2,y+11.5,10,col,800,'center');}
function panel(c,x,y,w,h){box(c,x,y,w,h,C.panel,C.line,10);}
function titleMark(c,x,y,sz=23){c.save();c.translate(x,y);box(c,0,0,sz,sz,C.amber,null,4);c.fillStyle='#172028';c.beginPath();c.moveTo(sz*.24,sz*.24);c.lineTo(sz*.78,sz*.24);c.lineTo(sz*.57,sz*.46);c.lineTo(sz*.39,sz*.46);c.lineTo(sz*.39,sz*.77);c.lineTo(sz*.24,sz*.77);c.closePath();c.fill();c.restore();}
function newPresentation(){return {effects:[],beams:[],floaters:[],flash:0,lastRun:-1,notice:'',menu:createMenu()};}
function updatePresentation(v,s,events,dt){if(v.lastRun!==s.run){v.effects=[];v.beams=[];v.floaters=[];v.flash=0;v.lastRun=s.run;}if(s.mode!=='play'&&s.mode!=='results')return;for(const e of events){if(e.type==='impact'){v.beams.push({...e,life:.12,age:0});if(!s.settings.reduced)v.effects.push({items:spawnEffect('impact',[e.x,.55,e.y],(e.id*13+Math.round(e.t*100))>>>0),origin:e,age:0,kind:'impact'});}if(e.type==='break'){if(!s.settings.reduced)v.effects.push({items:spawnEffect('break',[e.x,.55,e.y],(e.id*19)>>>0),origin:e,age:0,kind:'break'});v.floaters.push({x:e.x,y:e.y-40,age:0,text:`+${e.units} UNITS`,color:C.amber});}if(e.type==='collect')v.floaters.push({x:e.x,y:e.y-20,age:0,text:`+${e.units} HOLD`,color:C.cyan});if(e.type==='hit')v.flash=.24;}let d=Math.max(0,Math.min(dt,.12));for(const list of [v.effects,v.beams,v.floaters])for(const e of list)e.age+=d;v.effects=v.effects.filter(x=>x.age<1.5).slice(-20);v.beams=v.beams.filter(x=>x.age<x.life).slice(-16);v.floaters=v.floaters.filter(x=>x.age<1.2).slice(-20);v.flash=Math.max(0,v.flash-d);}
function background(c){c.fillStyle=C.bg;c.fillRect(0,0,VIEW_W,VIEW_H);const g=c.createLinearGradient(0,0,0,VIEW_H);g.addColorStop(0,'#292c27');g.addColorStop(.28,'#191d1b');g.addColorStop(1,'#161918');c.fillStyle=g;c.fillRect(0,0,VIEW_W,VIEW_H);c.fillStyle='#ac8045';c.fillRect(0,0,VIEW_W,4);}
function dock(c,s){const {x,y,r}=DOCK;const p=s.player,k=stats(s);let inside=Math.hypot(p.x-x,p.y-y)<=r;
 c.save();c.translate(x,y);ellipse(c,0,8,99,86,'#121715a0');
 // A recessed steel intake bed, with an actual boundary that matches the safe radius.
 box(c,-94,-85,188,170,'#343c37','#858875',2);box(c,-86,-77,172,154,'#1a221e','#111713',2);
 for(let j=-62;j<=62;j+=12){box(c,-82,j,164,7,'#444e45',null,1);line(c,-82,j,-82+164,j,'#72766a',1);line(c,-82,j+7,82,j+7,'#131c18',2);}
 for(const xx of [-88,88]){box(c,xx-6,-77,12,154,'#5a5b4d','#b0a27b',1);for(let j=-64;j<65;j+=20)circle(c,xx,j,2,'#252c26');}
 for(const yy of [-83,75]){c.fillStyle='#292e29';c.fillRect(-94,yy,188,8);stripes(c,-94,yy,188,8,'#c4a45f',20);}
 c.save();c.setLineDash([20,9]);circle(c,0,0,r-1,null,inside?'#9ce0be':'#7ba991',2.5);c.restore();
 for(let a=-1;a<=1;a++){let X=a*32;line(c,X-9,-15,X,-5,'#87ad91',5);line(c,X,-5,X+9,-15,'#87ad91',5);}
 box(c,-69,-99,138,22,'#232b26','#59695c',1);text(c,'INTAKE D-01',0,-88,13,'#cfe5ca',800,'center');
 text(c,inside&&p.cargo>0?'UNLOADING':'REPAIR / DELIVERY',0,102,12,inside?C.cyan:'#c1c2ad',700,'center');
 if(inside&&p.cargo>0)bar(c,-57,62,114,6,1-p.cargo/k.cap,C.cyan,'#141c18');c.restore();}
function floor(c,s,images){
 c.fillStyle='#474b42';c.fillRect(0,0,W,H);if(images['yard-floor'])c.drawImage(images['yard-floor'],0,0,W,H);else if(images.floor){c.save();c.globalAlpha=.16;c.drawImage(images.floor,0,0,W,H);c.restore();}
 // Broad pools of overhead light and a quieter traffic aisle establish a physical yard.
 let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#161e1c55');g.addColorStop(.21,'#a49c7530');g.addColorStop(.54,'#c3b58a10');g.addColorStop(1,'#141c1966');c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let y of [18,178,333,488,643]){line(c,0,y,W,y,'#202824a0',2);line(c,0,y+2,W,y+2,'#91937d30',1);}
 for(let x of [16,218,535,835,1024]){line(c,x,15,x,H-15,'#232b24a0',2);line(c,x+2,15,x+2,H-15,'#8b8b7630',1);}
 // Painted transit lane, not twenty UI rectangles. Bay marks stay under the actual collision positions.
 c.fillStyle='#24352c60';c.fillRect(12,18,205,H-36);line(c,217,18,217,H-18,'#bd9a54',3);line(c,225,18,225,H-18,'#8d7749',1.5);
 for(let j=0;j<4;j++){let y=102+j*155;for(let i=0;i<5;i++){let x=310+i*150;const col='#a5a38b72';
  // Only the corner marks and a lightly stained footprint remain when a bay is empty.
  for(const a of [-1,1])for(const b of [-1,1]){line(c,x+a*48,y+b*40,x+a*34,y+b*40,col,2);line(c,x+a*48,y+b*40,x+a*48,y+b*27,col,2);}
  text(c,`${String(j*5+i+1).padStart(2,'0')}`,x-45,y+48,12,'#b0ad9366',700,'left','monospace');}}
 c.save();c.globalAlpha=.55;for(let j=0;j<3;j++){let y=180+j*77;if(y>432)break;line(c,111,y+15,111,y-10,'#b3a779',3);line(c,96,y+4,111,y-11,'#b3a779',3);line(c,111,y-11,126,y+4,'#b3a779',3);}c.restore();
 // Fixed, low-contrast tire and oil traces. Decorative, never collision geometry.
 
 // Perimeter beams, recessed drainage and bolted strips provide visual enclosure.
 for(const yy of [0,H-16]){c.fillStyle='#262e28';c.fillRect(0,yy,W,16);line(c,0,yy+(yy?0:15),W,yy+(yy?0:15),'#878777',2);for(let x=18;x<W;x+=80){box(c,x,yy+3,54,9,'#141b17','#5b6355',1);for(let z=5;z<48;z+=8)line(c,x+z,yy+4,x+z,yy+11,'#525a4d',1);}}
 for(const xx of [0,W-9]){c.fillStyle='#252c26';c.fillRect(xx,0,9,H);line(c,xx===0?9:xx,0,xx===0?9:xx,H,'#6a6e5e',1);}
 c.save();c.translate(25,34);text(c,'SECTOR',0,10,12,'#9ea28a',700);text(c,'07',0,51,56,'#b8baa0',900,'left','Arial Narrow, Arial, sans-serif');line(c,0,85,152,85,'#6f7460',2);text(c,'RECLAMATION',0,102,13,'#d0ccb0',800);c.restore();
 c.save();c.translate(29,406);text(c,'I   Standard',0,0,12,'#e6b874',700);text(c,'II  Armored',0,19,12,'#b1d9de',700);text(c,'!   Volatile',0,38,12,'#ff9d85',700);c.restore();
 dock(c,s);
}
function crate(c,item,images,s){const t=TYPES[item.type],x=item.x,y=item.y;let name=item.state==='breaking'?`burst-${String(Math.min(12,Math.round(item.age/3*12))).padStart(2,'0')}`:item.state==='destroyed'?'destroyed':item.hp<=item.maxHp*.5?'damaged':'intact';if(s.settings.reduced&&item.state!=='intact')name='destroyed';
 if(item.state==='intact'){c.save();c.translate(x+4,y+19);c.scale(1,.48);const shade=c.createRadialGradient(0,0,10,0,0,46);shade.addColorStop(0,'#101711c0');shade.addColorStop(.48,'#10171180');shade.addColorStop(1,'#10171100');c.fillStyle=shade;c.fillRect(-46,-46,92,92);c.restore();}else if(item.age>5)c.globalAlpha=clamp((7-item.age)/2,0,1);
 const im=images[`${item.type}-${name}`]??images[name];if(im){const size=264;c.drawImage(im,x-size/2,y-size*.545,size,size);}else{box(c,x-31,y-32,62,56,'#bb874c','#ddac77',3);line(c,x-29,y-27,x+28,y+19,'#5a4631',3);}
 c.globalAlpha=1;if(item.state==='intact'){
  const wounded=item.hp<item.maxHp;
  if(wounded){bar(c,x-27,y-49,54,4,item.hp/item.maxHp,t.color,'#19221d');}
  if(item.flash>0){c.globalAlpha=.72;circle(c,x,y,40,null,'#ffe8ae',2);c.globalAlpha=1;}
  // A physical-style class tag, rather than a full floating card on every object.
  const tag=item.type==='standard'?'I':item.type==='armored'?'II':'!';
  const col=item.type==='volatile'?'#ff8b6f':item.type==='armored'?'#8bc9dd':'#e6b874';box(c,x-10,y+32,20,15,'#202821',null,1);text(c,tag,x,y+39,11,col,800,'center','monospace');
 }
}
function drop(c,d,s){let x=d.x,y=d.y;const pulse=s.settings.reduced?0:Math.sin(s.active*5+d.id)*1.6;ellipse(c,x,y+9,25,11,'#18231ab0');
 for(let i=0;i<Math.min(3,d.units);i++){const X=x-13+i*13,Y=y-9+pulse;box(c,X,Y,10,20,'#859f82','#d6e7b2',1);box(c,X+2,Y+4,6,12,'#427359',null,1);line(c,X+2,Y+2,X+8,Y+2,'#ead09a',2);}
 box(c,x-15,y+20,30,17,'#202c24','#74937a',1);text(c,`${d.units}`,x,y+28.5,12,'#d6efc5',800,'center','monospace');}
function hazard(c,h){const pre=h.remaining>0;let q=pre?1-h.remaining/h.delay:1;let a=pre?.15+.12*q:Math.max(0,.6*(1-h.age/.65));circle(c,h.x,h.y,h.r,`rgba(255,92,74,${a})`,'#ff826f',2);if(pre){c.save();c.setLineDash([8,6]);circle(c,h.x,h.y,h.r-6,null,'#ffc0a2',2);c.restore();circle(c,h.x,h.y,h.r*(.1+.9*q),null,'#ff9b79',1);if(h.type==='security'){const yy=h.y-h.r-12;c.save();c.shadowColor='#ff7b64';c.shadowBlur=12;box(c,h.x-21,yy-8,42,16,'#263238','#ff826f',5);circle(c,h.x-27,yy,8,'#213139','#ffa28d',2);circle(c,h.x+27,yy,8,'#213139','#ffa28d',2);circle(c,h.x,yy,5,'#ffb49c');c.restore();line(c,h.x,yy+10,h.x,h.y-h.r+4,'#ff9b79',1);}box(c,h.x-57,h.y-18,114,35,'#241d17d8',null,2);text(c,h.type==='volatile'?'Rupture':'Security scan',h.x,h.y-9,12,'#ffe1c8',800,'center');text(c,Math.max(0,h.remaining).toFixed(1)+'s',h.x,h.y+8,13,'#ffe1c8',800,'center','monospace');}else{circle(c,h.x,h.y,h.r*(.2+.8*h.age/.65),null,'#fff0c1',4);}}
function rover(c,s){const p=s.player,k=stats(s);const moving=Math.hypot(p.vx,p.vy)>20;const inside=Math.hypot(p.x-DOCK.x,p.y-DOCK.y)<=DOCK.r;
 if(!inside&&p.cargo<k.cap&&s.drops.some(d=>Math.hypot(d.x-p.x,d.y-p.y)<k.magnet+12))circle(c,p.x,p.y,k.magnet,null,'#b1d9a340',1.6);
 ellipse(c,p.x+5,p.y+11,41,25,'#101711b0');c.save();c.translate(p.x,p.y);c.rotate(p.angle);
 // Mechanical tracked chassis: rubber, wheel hubs, fenders, cooling grilles, a yellow cutter nose.
 for(const y of [-23,23]){box(c,-29,y-9,53,18,'#171a17','#818477',3);for(let i=0;i<7;i++){let phase=(moving&&!s.settings.reduced?Math.floor(s.active*25)%3:0);box(c,-27+i*7+phase,y-7,3,14,'#555c51',null,0);}for(let x of [-20,-2,17]){circle(c,x,y,5,'#687365','#212821',1);circle(c,x,y,2.2,'#262d26');}}
 let body=c.createLinearGradient(0,-20,0,20);body.addColorStop(0,'#e0d4ad');body.addColorStop(.48,'#b6ad8d');body.addColorStop(1,'#736f56');box(c,-26,-18,50,36,body,'#ebd8aa',4);box(c,-27,-15,6,30,'#494f43',null,1);box(c,-19,-13,20,26,'#303b35','#777c67',2);for(let i=0;i<5;i++)line(c,-16,-9+i*4,-2,-9+i*4,'#6a7565',2);
 box(c,4,-15,17,30,'#bf8c3e','#e6be77',3);box(c,7,-11,10,22,'#423f30','#f0c785',2);box(c,20,-9,10,18,'#5b655a','#aab4a0',2);box(c,29,-6,14,12,'#8b9c90','#313c35',2);box(c,38,-4,8,8,'#253a30',null,1);line(c,45,-3,45,3,p.disabled?'#6a6352':'#ddffe0',3);
 for(const y of [-13,13]){circle(c,-22,y,2,'#d9c189');circle(c,13,y,2,'#665232');}for(const y of [-11,11]){circle(c,22,y,3,p.disabled?'#4f4740':'#fff1ad');}text(c,'01',-8,0,8,'#c6cdb4',800,'center','monospace');c.restore();
 if(p.disabled){text(c,'RIG OFFLINE',p.x,p.y-44,12,C.red,900,'center');return;}
 if(p.invuln>0)circle(c,p.x,p.y,35,null,'#b2d9ba',2);
 if(p.hull<k.maxHull)bar(c,p.x-28,p.y-42,56,4,p.hull/k.maxHull,C.cyan,'#202720');
 if(p.cargo>=k.cap)text(c,'HOLD FULL',p.x,p.y+43,12,C.amber,800,'center');
}
function visualEffects(c,v,images){for(const e of v.effects){for(const p of e.items){const u=sampleParticle(p,e.age);if(!u)continue;const x=e.origin.x+(u.position[0]-e.origin.x)*44,y=e.origin.y+(u.position[2]-e.origin.y)*44-u.position[1]*38;const z=u.size*47,im=images[p.type==='sparks'?'spark':'dust'];c.globalAlpha=u.opacity;if(im)c.drawImage(im,x-z*2,y-z*2,z*4,z*4);else circle(c,x,y,z,p.type==='sparks'?C.amber:'#c9b494');}}c.globalAlpha=1;
 for(const b of v.beams){c.globalAlpha=1-b.age/b.life;line(c,b.fromX,b.fromY,b.x,b.y,'#8ae4ee',8);line(c,b.fromX,b.fromY,b.x,b.y,'#fff3bc',2);circle(c,b.x,b.y,8,null,C.amber,2);}c.globalAlpha=1;
 for(const f of v.floaters){c.globalAlpha=Math.max(0,1-f.age/1.2);text(c,f.text,f.x,f.y-f.age*26,13,f.color,800,'center');}c.globalAlpha=1;}
function arena(c,s,v,images,view){c.save();rr(c,ARENA.x,ARENA.y,W,H,2);c.clip();c.translate(ARENA.x,ARENA.y);floor(c,s,images);for(const h of s.strikes)hazard(c,h);
 const entities=[...s.crates.map(x=>({y:x.y,k:0,x})),...s.drops.map(x=>({y:x.y,k:1,x}))].sort((a,b)=>a.y-b.y);for(const o of entities){if(o.k===0)crate(c,o.x,images,s);else drop(c,o.x,s);}rover(c,s);
 if(s.mode==='play'&&view.pointer&&Number.isFinite(view.aimX)){const t=nearestTarget(s,view.aimX,view.aimY,!!view.auto);if(t){c.save();c.setLineDash([6,5]);circle(c,t.x,t.y,45,null,'#fff0b8',2);c.restore();}if(view.aimX>=0&&view.aimX<=W&&view.aimY>=0&&view.aimY<=H){circle(c,view.aimX,view.aimY,11,null,'#d2fff2',1.5);for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])line(c,view.aimX+Math.cos(a)*8,view.aimY+Math.sin(a)*8,view.aimX+Math.cos(a)*15,view.aimY+Math.sin(a)*15,'#d2fff2',1.2);}}
 visualEffects(c,v,images);if(v.flash>0&&!s.settings.reduced){c.strokeStyle='#ff5a55';c.lineWidth=9;c.globalAlpha=v.flash*2;c.strokeRect(0,0,W,H);c.globalAlpha=1;}
 c.restore();rr(c,ARENA.x,ARENA.y,W,H,2);c.strokeStyle='#827b64';c.lineWidth=2;c.stroke();}
function metric(c,labelText,value,x,y,w,col=C.ink,sub=''){label(c,labelText,x,y);text(c,value,x,y+34,35,col,800,'left','monospace');if(sub)text(c,sub,x+w,y,11,C.muted,500,'right');}
function hud(c,s){
 // Instrument header: one hierarchy, four metrics, no cards.
 c.fillStyle='#1c211e';c.fillRect(0,4,VIEW_W,105);line(c,28,108,1412,108,'#6d6d57',1);
 titleMark(c,28,25,27);text(c,'CARGO CRUSH',65,37,27,C.ink,900,'left','Arial Narrow, Arial, sans-serif');text(c,'Reclamation shift 07',29,75,14,'#c4bca5',500);
 for(const x of [287,550,795,1078])line(c,x,20,x,91,'#41473b',1);
 const final=s.active>=240;metric(c,'Time left',timeText(300-s.active),309,26,219,final?C.red:C.ink,final?'FINAL MINUTE':'');bar(c,309,87,218,4,(300-s.active)/300,final?C.red:C.amber,'#41473c');
 metric(c,'Score',s.score.toString().padStart(5,'0'),573,26,200,C.ink);text(c,`Best ${s.best}`,573,87,12,C.muted,500);
 metric(c,'Delivered',`${s.banked} / ${CONTRACT}`,817,26,241,C.cyan);bar(c,817,87,239,4,s.banked/CONTRACT,C.cyan,'#41473c');
 metric(c,'Workshop credits',s.credits,1102,26,288,C.amber,`${s.choices}/4 upgrades`);text(c,'Bank cargo to earn credits',1102,87,12,C.muted,500);
}
function upgradePanel(c,s){const x=1090,w=322,k=stats(s);
 c.fillStyle='#232923';c.fillRect(x,120,w,680);line(c,x,120,x,800,'#767765',2);line(c,x+w,120,x+w,800,'#41493f',1);line(c,x,120,x+w,120,'#606550',1);
 text(c,'RIG  /  01',x+18,144,19,C.ink,800,'left','Arial Narrow, Arial, sans-serif');text(c,'REMOTE OPERATOR',x+w-18,144,10,'#989f8d',700,'right');
 const readings=[['Hull',Math.round(s.player.hull)+'/'+k.maxHull,s.player.hull/k.maxHull,C.cyan],['Cutter heat',Math.round(s.player.heat)+'%',s.player.heat/100,s.player.overheated?C.red:C.amber],['Cargo hold',s.player.cargo+'/'+k.cap,s.player.cargo/k.cap,s.player.cargo>=k.cap?C.amber:C.cyan]];
 readings.forEach((r,i)=>{let y=178+i*39;text(c,i===1&&s.player.overheated?'Cooling down':r[0],x+18,y,13,C.muted,600);text(c,r[1],x+w-18,y,14,r[3],700,'right','monospace');bar(c,x+18,y+12,w-36,5,r[2],r[3],'#465045');});
 line(c,x+18,306,x+w-18,306,'#606550',1);text(c,'Equipment',x+18,324,19,C.ink,800);text(c,'1–3',x+w-18,324,13,C.muted,600,'right','monospace');
 for(let i=0;i<3;i++){const b=BRANCHES[i],t=s.upgrades[i],Y=346+i*138;let avail=t<2&&s.credits>=b.tiers[t].cost&&s.banked>=(b.tiers[t].minBanked??0)&&s.choices<4&&s.mode==='play';
  c.fillStyle=avail?'#454535':'#292f28';c.fillRect(x+13,Y,w-26,126);if(avail){c.fillStyle=C.amber;c.fillRect(x+13,Y,3,126);}line(c,x+14,Y+126,x+w-14,Y+126,'#535b49',1);
  box(c,x+23,Y+10,27,26,avail?C.amber:'#41493c',null,1);text(c,i+1,x+36.5,Y+23,16,avail?'#23271e':C.ink,800,'center','monospace');text(c,b.name[0]+b.name.slice(1).toLowerCase(),x+60,Y+23,19,C.ink,800);text(c,`${t}/2`,x+w-25,Y+23,12,C.muted,600,'right');
  for(let j=0;j<2;j++){const q=b.tiers[j],Y2=Y+52+j*38,owned=j<t,locked=j>t||s.choices>=4&&!owned;const selected=j===t&&!locked;
   circle(c,x+34,Y2+1,6,owned?C.cyan:selected&&avail?C.amber:null,owned?C.cyan:'#79826c',1.4);if(j===0)line(c,x+34,Y2+7,x+34,Y2+32,'#66705e',1.2);
   text(c,q.name,x+48,Y2,14,owned?C.cyan:locked?'#999e8e':C.ink,700);text(c,owned?'Fitted':`${q.cost}`,x+w-25,Y2,13,owned?C.cyan:locked?'#a5a999':C.amber,700,'right','monospace');text(c,q.desc,x+48,Y2+16,11,locked?'#929988':C.muted,500);}
 }
 text(c,s.choices>=4?'All four modifications fitted.':'Tier II opens at 140 delivered.',x+18,782,12,s.choices>=4?C.cyan:C.muted,600);
}
function footer(c,s){
 c.fillStyle='#1e241f';c.fillRect(28,815,1040,63);line(c,28,815,1068,815,'#59614e',1);
 const context=s.player.overheated?'Cutter overheated — let it cool.':s.player.cargo>=stats(s).cap?'Hold full — return to Intake D-01.':s.notice&&s.noticeUntil>s.active?s.notice.replaceAll(' · ','  /  '):'Cut containers. Collect salvage. Return to intake.';
 text(c,context,43,832,14,s.player.overheated?C.red:s.player.cargo>=stats(s).cap?C.amber:C.ink,700);
 const controls=[['WASD','Move'],['Mouse','Aim + cut'],['Space','Auto-cut'],['1–3','Upgrade'],['Esc','Pause']];let xx=43;for(const [key,action] of controls){const kw=key.length*8+16;box(c,xx,850,kw,19,'#394236','#66705d',2);text(c,key,xx+kw/2,859.5,11,C.ink,700,'center','monospace');text(c,action,xx+kw+8,860,12,C.muted,500);xx+=kw+action.length*6.5+35;}
 box(c,1090,815,322,63,'#313a2e','#60694e',2);text(c,'Pause',1108,838,20,C.ink,800);text(c,`${timeText(s.pauseLeft)} lease`,1393,838,13,C.muted,600,'right','monospace');text(c,'Esc',1108,860,12,C.muted,600);
}
function button(c,b,hover){const active=hover===b.id;const fill=b.primary?(active?'#ffcf81':'#d9a75c'):(active?'#454c3f':'#292f28');box(c,b.x,b.y,b.w,b.h,fill,b.primary?'#efd29a':'#6b715c',2);text(c,b.label,b.x+b.w/2,b.y+b.h/2,17,b.primary?'#20241b':C.ink,800,'center');}
function buttons(s,v){if(isSpatialMenu(s))return menuOptions(s,v?.menu);const b=(id,label,x,y,w,h,primary=false)=>({id,label,x,y,w,h,primary});if(s.mode==='play')return [b('pause','PAUSE',1090,815,322,63),...BRANCHES.map((_,i)=>b(`upgrade${i}`,'',1103,346+i*138,296,127))];if(s.mode==='pause')return [b('resume','Resume shift',516,438,408,54,true),b('settings','Settings',516,504,408,48),b('restart','Restart run',516,564,200,48),b('title','Exit to title',724,564,200,48)];if(s.mode==='settings')return [b('mute',`SOUND · ${s.settings.muted?'OFF':'ON'}`,516,409,408,54),b('motion',`REDUCED MOTION · ${s.settings.reduced?'ON':'OFF'}`,516,475,408,54),b('back','Back',516,550,408,54,true)];if(s.mode==='results')return [b('restart','New shift',458,664,250,55,true),b('title','Exit to title',722,664,260,55)];return [];}
function buttonAt(s,x,y,v){if(isSpatialMenu(s))return spatialButtonAt(s,v?.menu??createMenu(),x,y);return buttons(s,v).find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.id??null;}
function overlay(c,s,view,images){c.fillStyle='#121711d9';c.fillRect(0,0,VIEW_W,VIEW_H);const res=s.mode==='results';const x=res?402:470,y=res?182:240,w=res?636:500,h=res?580:420;box(c,x,y,w,h,'#242b23','#797c63',2);box(c,x,y,w,5,s.mode==='results'?C.amber:C.cyan,null,0);
 if(s.mode==='pause'){label(c,'Shift interrupted',516,275,C.cyan);text(c,'Paused',516,326,42,C.ink,900);text(c,'ACTIVE CLOCK',516,374,12,C.muted,700);text(c,timeText(300-s.active),516,404,27,C.ink,800,'left','monospace');text(c,'PAUSE LEASE',924,374,12,C.muted,700,'right');text(c,timeText(s.pauseLeft),924,404,27,s.pauseLeft<20?C.red:C.amber,800,'right','monospace');text(c,s.pauseLeft<20?'Lease almost expired — automatic resume.':'Lease drains even in Settings.',720,637,12,C.muted,600,'center');}
 if(s.mode==='settings'){label(c,'Operator preferences',516,275,C.cyan);text(c,'Settings',516,326,42,C.ink,900);text(c,s.settingsFrom==='pause'?`Pause lease ${timeText(s.pauseLeft)} · Active ${timeText(300-s.active)}`:'Sound and effects are optional.',516,372,13,C.muted,600);}
 if(res){label(c,'End-of-shift report',458,218,C.amber);text(c,resultRank(s),458,273,48,C.ink,900);text(c,s.banked>=CONTRACT?'Contract complete':'Contract incomplete — try another shift',458,321,15,s.banked>=CONTRACT?C.cyan:C.amber,800);text(c,s.score.toString().padStart(5,'0'),458,377,44,C.amber,900,'left','monospace');text(c,'FINAL SCORE',458,410,11,C.muted,700);const labels=[['UNITS BANKED',`${s.banked}/${CONTRACT}`],['CRATES BROKEN',s.broken],['CARGO LOST',s.lost],['HIGHEST SCORE',s.best]];for(let i=0;i<labels.length;i++){const X=458+(i%2)*270,Y=440+Math.floor(i/2)*57;label(c,labels[i][0],X,Y);text(c,labels[i][1],X,Y+25,21,C.ink,800,'left','monospace');}line(c,458,552,982,552,C.line);label(c,'FINAL BUILD',458,575,C.amber);text(c,BRANCHES.map((b,i)=>`${b.name} ${s.upgrades[i]}/2`).join('   /   '),458,607,15,C.ink,700);text(c,`Active ${timeText(s.active)} · Wall ${timeText(s.wall)} · ${s.delivs} deliveries`,458,634,12,C.muted,600);}
 for(const b of buttons(s))button(c,b,view.hover);}
function render(c,s,v,images={},view={}){if(isSpatialMenu(s)){renderSpatialMenu(c,s,v.menu??(v.menu=createMenu()),images,view);return;}background(c);hud(c,s);arena(c,s,v,images,view);upgradePanel(c,s);footer(c,s);if(s.mode!=='play')overlay(c,s,view,images);}

return {VIEW_W,VIEW_H,ARENA,newPresentation,updatePresentation,buttons,buttonAt,render};
})();
const app=(()=>{
const {isSpatialMenu,resetMenu,menuPointer,menuLeave,stepMenu,menuAction,menuNavigate,menuSelected}=menuModule;
const {makeState,command,advance,upgrade,takeEvents,stats,timeText,W,H,CONTRACT}=core;
const {render,VIEW_W,VIEW_H,ARENA,buttonAt,buttons,newPresentation,updatePresentation}=renderModule;
const crateNames=['intact','damaged','destroyed',...Array.from({length:13},(_,i)=>'burst-'+String(i).padStart(2,'0'))];const spriteNames=[...crateNames,'dust','spark','hero','floor','yard-title','yard-floor','menu-warehouse','menu-console','menu-cargo',...['armored','volatile'].flatMap(t=>crateNames.map(n=>t+'-'+n))];
async function mount(canvas,options={}){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas 2D is required');const assets=options.embedded??globalThis.CARGO_EMBEDDED??{};
 const path=name=>assets[name]??`./assets/mc12/${name}`;const images={};await Promise.all(spriteNames.map(async name=>{const img=new Image();img.src=path(name+'.png');await img.decode();images[name]=img;}));
 let s=makeState(),v=newPresentation(),running=true,raf=0,last=performance.now(),lastStatus='',input={x:0,y:0,fire:false,auto:false,pointer:false,aimX:null,aimY:null},key=new Set(),firePointer=null,movePointer=null,moveOrigin=null,moveVec={x:0,y:0},hover=null;const removers=[];
 let audio=null,master=null,bufs={},audioGeneration=0;
 const listen=(target,type,fn,opt)=>{target.addEventListener(type,fn,opt);removers.push(()=>target.removeEventListener(type,fn,opt));};
 try{const stored=JSON.parse(localStorage.getItem('cargo-crush-v1')||'{}');s.best=Math.max(0,Number(stored.best)||0);s.settings.muted=!!stored.muted;s.settings.reduced=stored.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{}
 function save(){try{localStorage.setItem('cargo-crush-v1',JSON.stringify({best:s.best,muted:s.settings.muted,reduced:s.settings.reduced}));}catch{}}
 function clear(){key.clear();firePointer=null;movePointer=null;moveOrigin=null;moveVec={x:0,y:0};input={x:0,y:0,fire:false,auto:false,pointer:false,aimX:null,aimY:null};}
 async function initAudio(){if(s.settings.muted)return;try{if(!audio){audio=new AudioContext();master=audio.createGain();master.gain.value=.42;master.connect(audio.destination);for(const name of ['impact.wav','break.wav'])bufs[name]=fetch(path(name)).then(r=>r.arrayBuffer()).then(a=>audio.decodeAudioData(a)).catch(()=>null);}await audio.resume();}catch{}}
 function playAudio(e){if(!audio||audio.state!=='running'||s.settings.muted||!master)return;let n=e.type==='impact'?'impact.wav':e.type==='break'?'break.wav':null;if(n){const gen=audioGeneration;bufs[n]?.then(b=>{if(!b||!running||gen!==audioGeneration||s.settings.muted||s.mode!=='play')return;const a=audio.createBufferSource();a.buffer=b;a.connect(master);a.start();a.onended=()=>a.disconnect();});return;}
 const hz={collect:740,delivery:880,upgrade:1120,hit:130,disabled:85,final:420,warning:235}[e.type];if(!hz)return;const a=audio.createOscillator(),g=audio.createGain();a.type=e.type==='hit'?'triangle':'sine';const t=audio.currentTime;a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(hz*(e.type==='hit'?.52:1.35),t+.12);g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);a.connect(g);g.connect(master);a.start(t);a.stop(t+.17);a.onended=()=>{a.disconnect();g.disconnect();};}
 function sampleInput(){const k=code=>key.has(code);return {...input,x:Math.max(-1,Math.min(1,Number(k('KeyD')||k('ArrowRight'))-Number(k('KeyA')||k('ArrowLeft'))+moveVec.x)),y:Math.max(-1,Math.min(1,Number(k('KeyS')||k('ArrowDown'))-Number(k('KeyW')||k('ArrowUp'))+moveVec.y)),auto:k('Space')||(firePointer!==null&&input.auto),fire:k('Space')||firePointer!==null};}
 function tick(now){const dt=Math.max(0,(now-last)/1000);last=now;const was=s.mode,prior=s.run;if(isSpatialMenu(s)){const ready=stepMenu(v.menu,s,document.hidden?0:dt);if(ready){s=command(s,'play');clear();void initAudio();}}else advance(s,dt,document.hidden?{}:sampleInput());let ev=takeEvents(s);updatePresentation(v,s,ev,dt);for(const e of ev)playAudio(e);if(was!==s.mode){if(s.mode!=='play')clear();if(s.mode==='results')save();}if(prior!==s.run)audioGeneration++;}
 function status(){const t=s.mode==='play'?`Cargo Crush. ${timeText(300-s.active)} remaining. ${s.banked} of ${CONTRACT} units banked. ${s.player.cargo} units carried.`:s.mode==='results'?`Shift complete. ${s.score} points. ${s.banked} units banked.`:s.mode==='pause'?`Paused. ${timeText(s.pauseLeft)} pause lease.`:s.mode==='settings'?'Settings. Toggle sound and reduced motion.':v.menu.page==='inspect'?(v.menu.scanComplete?'Cargo inspection complete. Scan again or return to console.':'Cargo inspection in progress.'):'Cargo Crush. Start shift, inspect cargo, or settings.';if(t!==lastStatus){lastStatus=t;if(options.status)options.status.textContent=t;}}
 function action(id){tick(performance.now());if(id?.startsWith('upgrade')){upgrade(s,Number(id.at(-1)));return;}if(!id)return;if(isSpatialMenu(s)&&menuAction(v.menu,s,id)){v.menu.hover=null;return;}const old=s.mode;const oldRun=s.run;s=command(s,id);if(id==='title')resetMenu(v.menu);if(isSpatialMenu(s)&&old!==s.mode){v.menu.hover=null;v.menu.focus=s.mode==='settings'?'mute':(v.menu.page==='inspect'?'menuHome':'play');}if(old!==s.mode||oldRun!==s.run){clear();audioGeneration++;if(s.mode==='play')void initAudio();}if(id==='mute'){if(master)master.gain.value=s.settings.muted?0:.42;if(!s.settings.muted)void initAudio();save();}if(id==='motion')save();if(id==='title')save();}
 function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*VIEW_W/r.width,y:(e.clientY-r.top)*VIEW_H/r.height};}
 listen(canvas,'pointermove',e=>{const p=point(e);hover=buttonAt(s,p.x,p.y,v);if(isSpatialMenu(s)){menuPointer(v.menu,p.x,p.y);v.menu.hover=hover;canvas.style.cursor=hover?'pointer':'default';return;}canvas.style.cursor='default';if(e.pointerId===movePointer&&moveOrigin){moveVec.x=Math.max(-1,Math.min(1,(p.x-moveOrigin.x)/48));moveVec.y=Math.max(-1,Math.min(1,(p.y-moveOrigin.y)/48));return;}input.aimX=p.x-ARENA.x;input.aimY=p.y-ARENA.y;input.pointer=true;});
 listen(canvas,'pointerdown',e=>{e.preventDefault();canvas.focus({preventScroll:true});const p=point(e),b=buttonAt(s,p.x,p.y,v);if(b){action(b);return;}if(s.mode!=='play')return;if(p.x<ARENA.x||p.x>ARENA.x+W||p.y<ARENA.y||p.y>ARENA.y+H)return;void initAudio();try{canvas.setPointerCapture(e.pointerId);}catch{}if(e.pointerType==='touch'&&p.x<ARENA.x+W*.42){movePointer=e.pointerId;moveOrigin=p;return;}if(e.button===0||e.pointerType==='touch'){firePointer=e.pointerId;input.aimX=p.x-ARENA.x;input.aimY=p.y-ARENA.y;input.pointer=true;input.auto=e.pointerType==='touch';}});
 function release(e){if(firePointer===e.pointerId){firePointer=null;input.auto=false;}if(movePointer===e.pointerId){movePointer=null;moveOrigin=null;moveVec={x:0,y:0};}}
 listen(canvas,'pointerleave',()=>{if(isSpatialMenu(s))menuLeave(v.menu);});listen(canvas,'pointerup',release);listen(canvas,'pointercancel',release);listen(canvas,'lostpointercapture',release);listen(canvas,'contextmenu',e=>e.preventDefault());
 const mapped=new Set(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Escape','Digit1','Digit2','Digit3','Enter']);
 listen(window,'keydown',e=>{if(!mapped.has(e.code)||e.altKey||e.metaKey||e.ctrlKey)return;if(e.target?.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return;e.preventDefault();if(isSpatialMenu(s)&&!e.repeat){if(['ArrowUp','KeyW','ArrowDown','KeyS'].includes(e.code)){v.menu.hover=null;menuNavigate(v.menu,s,['ArrowUp','KeyW'].includes(e.code)?-1:1);return;}if(e.code==='Enter'||e.code==='Space'){action(menuSelected(v.menu,s));return;}if(e.code==='Escape'&&s.mode==='title'&&v.menu.page==='inspect'){action('menuHome');return;}}if(e.code==='Escape'&&!e.repeat){action(s.mode==='play'?'pause':s.mode==='pause'?'resume':s.mode==='settings'?'back':s.mode==='results'?'title':null);return;}if(e.code==='Enter'&&!e.repeat){action(s.mode==='title'?'play':s.mode==='pause'?'resume':s.mode==='results'?'restart':s.mode==='settings'?'back':null);return;}if(/^Digit[123]$/.test(e.code)&&!e.repeat){action('upgrade'+(Number(e.code.at(-1))-1));return;}if(s.mode==='play'){key.add(e.code);if(e.code==='Space')void initAudio();}});listen(window,'keyup',e=>key.delete(e.code));
 function hide(){tick(performance.now());clear();if(s.mode==='play')action('pause');}listen(window,'blur',hide);listen(document,'visibilitychange',()=>{if(document.hidden)hide();else{tick(performance.now());clear();}});
 // The semantic mirror is screen-reader accessible; Canvas and keyboard remain the ordinary UI.
 function mirror(){if(!options.controls)return;const visible=buttons(s,v);const signature=visible.map(b=>b.id+':'+b.label).join('|');if(options.controls.dataset.signature===signature)return;options.controls.dataset.signature=signature;options.controls.replaceChildren();for(const b of visible){const btn=document.createElement('button');btn.textContent=b.label||`Upgrade ${b.id.at(-1)}`;btn.addEventListener('click',()=>action(b.id));options.controls.append(btn);}}
 function frame(now){if(!running)return;tick(now);render(ctx,s,v,images,{...input,hover});status();mirror();raf=requestAnimationFrame(frame);}function dispose(){if(!running)return;running=false;cancelAnimationFrame(raf);clear();save();for(const f of removers.splice(0))f();audioGeneration++;if(audio&&audio.state!=='closed')void audio.close();}listen(window,'pagehide',dispose,{once:true});listen(window,'pageshow',e=>{if(e.persisted)location.reload();});canvas.width=VIEW_W;canvas.height=VIEW_H;raf=requestAnimationFrame(frame);return {dispose};}

return {mount};
})();
try{await app.mount(document.querySelector('#game'),{status:document.querySelector('#status'),controls:document.querySelector('#controls')});document.querySelector('#loading').hidden=true;}catch(e){document.querySelector('#loading').textContent='Cargo Crush could not start: '+e.message;}
