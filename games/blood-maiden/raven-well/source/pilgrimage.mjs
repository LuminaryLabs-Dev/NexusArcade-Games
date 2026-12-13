// Shared 60 Hz simulation. All coordinates are ground-plane metres.
export function pilgrimage(cfg) {
 const {sites,home,realms}=cfg;
 const roles=['Crimson Witch','Gloam Witch','Grave Oracle'];
 const branches=[['Long Step','Raven Flight'],['Blood Ring','Eclipse']];
 const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), keep=(x,n)=>Math.min(n,Math.max(-n,x));
 const s={mode:'title',choice:0,chimes:true,prior:'title',events:[]};
 function emit(kind,p=s.p){s.events.push({kind,x:p.x,z:p.z})}
 function menu(mode){s.mode=mode;s.choice=0}
 function begin(role){
  Object.assign(s,{role,p:{...home},t:0,wall:0,pause:0,hp:4,charge:0,score:0,realm:0,visits:0,carry:[],spirits:[],rings:[],ranks:[0,0],dash:0,dx:0,dz:-1,inv:0,next:2,upgrades:0,combo:0,tip:'Steal a flame, then return to the well',hint:5,events:[],waves:0,grace:0,seals:[],warning:12});
  menu('run');emit('start')
 }
 const labels=()=>({
  title:['Play','Settings'],role:roles,rites:branches.map((b,i)=>b[s.ranks?.[i]||0]),
  pause:['Resume','Settings','Restart','Exit to title'],options:[s.chimes?'Mute chimes':'Enable chimes','Back'],
  result:['Play again','Exit to title']
 }[s.mode]||[]);
 function key(k){
  if(k==='pause'){
   if(s.mode==='run')menu('pause');
   else if(s.mode==='pause')menu('run');
   else if(s.mode==='options')menu(s.prior);
   return
  }
  if(s.mode==='run'){
   if(k==='act'&&s.charge<=0){
    s.dash=.19;s.inv=Math.max(s.inv,.45);
    s.charge=(s.role===1?1.45:2.25)-s.ranks[0]*.36;
    emit('step');pulse(1.7+s.ranks[1]*.72,false)
   }
   return
  }
  let n=labels().length;
  if(k==='prev'||k==='next'){s.choice=(s.choice+(k==='next'?1:n-1))%n;return}
  if(k!=='act')return;
  const i=s.choice;
  switch(s.mode){
   case 'role':begin(i);break;
   case 'result':menu(i?'title':'role');break;
   case 'rites':s.ranks[i]++;s.upgrades++;menu('run');s.inv=1;emit('rite');break;
   case 'options':if(i)menu(s.prior);else{s.chimes=!s.chimes;emit('rite')}break;
   case 'title':case 'pause':
    if(i===1){s.prior=s.mode;menu('options')}
    else if(s.mode==='title')menu('role');
    else if(i===2)begin(s.role);
    else menu(i===3?'title':'run');
  }
 }
 function pulse(r,banish){
  s.rings.push({...s.p,r,t:0});
  for(const e of s.spirits)if(d(s.p,e)<r){
   if(banish||s.role===2||s.ranks[1]===2){e.gone=true;s.score+=15;emit('banish',e)}
   else e.stun=2.2
  }
 }
 function tip(msg){s.tip=msg;s.hint=2.3}
 function advance(dt,x,z){
  if(s.mode!=='run')return;
  s.t+=dt;
  for(const k of ['charge','dash','inv','hint','grace'])s[k]=Math.max(0,s[k]-dt);
  const len=Math.hypot(x,z);
  if(len&&s.dash<=0){s.dx=x/len;s.dz=z/len}
  const speed=s.dash?15+s.ranks[0]*2:len?4.65:0;
  s.p.x=keep(s.p.x+s.dx*dt*speed,10);
  s.p.z=keep(s.p.z+s.dz*dt*speed,6.5);
  s.walk=speed;
  s.rings.forEach(r=>r.t+=dt);s.rings=s.rings.filter(r=>r.t<.56);
  const pressure=s.carry.length;
  const finale=s.t>=240;
  // The Crown predicts an escape route. A warned seal can be crossed with Raven Step.
  if(s.t>=s.warning){
   const count=finale?3:s.realm>3?2:1;
   const vx=s.p.x,vz=s.p.z;
   for(let i=0;i<count;i++){
    const k=(i-(count-1)/2)*3.7;
    const u=s.walk?s.dx:0,v=s.walk?s.dz:1;
    s.seals.push({x:keep(vx+u*3.2-v*k,9.6),z:keep(vz+v*3.2+u*k,6),age:0,spent:false})
   }
   s.warning=s.t+(finale?3.6:Math.max(4.8,8-.42*s.realm));emit('warn')
  }
  for(const a of s.seals){
   a.age+=dt;
   if(a.age<1.04||a.spent||d(s.p,a)>1.9)continue;
   a.spent=true;
   if(s.inv>0){s.score+=40;tip('Raven escape +40');emit('banish')}
   else{s.combo=0;s.carry.pop();s.inv=1.6;emit('hit');tip('Seal broke your chain')}
  }
  s.seals=s.seals.filter(a=>a.age<1.63);
  if(s.t>=s.next){
   const angle=++s.waves*2.39996;
   s.next=s.t+Math.max(1.4,5.8-s.realm*.21-pressure*.65-(finale?1:0));
   if(s.spirits.length<10)s.spirits.push({x:Math.cos(angle)*10,z:Math.sin(angle)*6.4,stun:1,age:0});
  }
  for(const e of s.spirits){
   e.age+=dt;e.stun=Math.max(0,e.stun-dt);
   if(e.gone||e.stun>0)continue;
   const gap=d(e,s.p)||.001;
   const step=dt*(1.25+s.realm*.113+pressure*.46+(finale?.46:0));
   if(gap<.72&&s.inv===0){
    s.hp--;s.inv=1.65;s.combo=0;s.carry.pop();e.gone=true;emit('hit');tip('Caught • last flame lost');
    if(s.hp<=0){Object.assign(s.p,home);s.hp=4;s.carry=[];s.spirits=[];s.score=Math.max(0,s.score-120);tip('Revived at the well • −120')}
   }else if(gap<.9&&s.dash){e.gone=true;s.score+=15;emit('banish',e)}
   else{e.x+=(s.p.x-e.x)*step/gap;e.z+=(s.p.z-e.z)*step/gap}
  }
  s.spirits=s.spirits.filter(e=>!e.gone&&e.age<28);
  for(let i=0;i<sites.length;i++){
   if(d(s.p,sites[i])>1.25||s.carry.includes(i)||s.grace)continue;
   s.carry.push(i);emit('steal',sites[i]);
   tip(s.carry.length===3?'Triple • return to the well':'Another flame multiplies the offering')
  }
  if(s.carry.length&&d(s.p,home)<1.42){
   const n=s.carry.length;
   const award=(n*n*50+10*Math.min(5,s.combo))*(finale?2:1);
   s.score+=award;s.combo++;s.visits++;s.realm=Math.min(realms.length-1,Math.floor(s.visits/2));
   s.hp=Math.min(4,s.hp+(s.role===0||n===3?1:0));
   pulse(3.8+s.ranks[1],true);emit('bank');tip('Offering +'+award+' • '+realms[s.realm]);
   s.carry=[];s.grace=.35;
   if(s.upgrades<2&&s.visits>=[2,6][s.upgrades])menu('rites')
  }
 }
 function tick(delta,x=0,z=0){
  if(!['run','pause','rites','options'].includes(s.mode)||s.mode==='options'&&s.prior==='title')return;
  const dt=Math.max(0,Math.min(delta,420-s.wall));s.wall+=dt;
  let rest=dt;
  if(s.mode!=='run'){
   const use=Math.min(rest,120-s.pause);s.pause+=use;rest-=use;
   if(s.pause>=120){
    if(s.mode==='rites')key('act');else menu('run')
   }
  }
  // When backgrounded, elapsed time still counts. Avoid unbounded catch-up.
  if(rest>.5){s.t+=rest-.5;rest=.5}
  while(rest>1e-8&&s.mode==='run'&&s.t<300){
   const h=Math.min(1/60,rest);advance(h,x,z);rest-=h
  }
  if(s.t>=300-1e-6||s.wall>=420-1e-6){s.t=300;menu('result');emit('end')}
 }
 return {s,tick,key,labels,roles,branches}
}
