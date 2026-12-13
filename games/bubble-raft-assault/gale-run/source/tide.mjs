export function tide(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function init(){
  Object.assign(s,{x:0,v:0,y:0,vy:0,t:0,rest:0,wall:0,dist:0,score:0,hits:0,misses:0,chain:0,air:0,low:0,perfect:0,
   nr:0,speed:11,wind:0,realm:0,oxygen:2,shields:1,slow:0,hit:0,charge:0,held:false,flash:0,boost:0,stars:0,ranks:[0,0],cool:0,events:[],fog:0});
  menu('run');event('start','Ride the green arch')
 }
 init();menu('title');s.events.length=0;
 function row(n){
  const code=(Math.imul(n+139,2654435761)>>>0)^(Math.imul(n+29,1779033703)>>>3);
  const low=n===0?1:n===1?0:((code>>>4)%3);
  const high=(low+1+((code>>>11)&1))%3;
  const block=3-low-high;
  return {n,z:(n+1)*cfg.spacing,low,high,block,drift:n>=4&&n%3===1,treasure:n%5===4}
 }
 function lane(r,idx){return cfg.lanes[idx]+(r.drift&&idx!==r.block?Math.sin(s.t*1.6+r.n)*1.12:0)}
 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Race again','Exit to title'];
   default:return []
  }
 }
 function control(k){
  if(k==='pause'){
   if(s.mode==='pause')menu('run');else if(s.mode==='run')menu('pause');else if(s.mode==='settings')menu(s.from);
   return
  }
  if(k==='restart'){init();return}
  if(s.mode==='run'){
   if(k==='go'&&!s.y&&!s.cool){
    if(!s.oxygen){event('miss','Refill at a sea gate');return}
    s.held=true
   }
   if(k==='up'&&s.held){
    if(s.charge>.12){s.oxygen--;s.vy=5.1+6.3*s.charge;s.y=.01;event('lift')}
    s.held=false;s.charge=0
   }
   return
  }
  const n=options().length;
  if(k==='next'||k==='prev'){s.choice=(s.choice+(k==='next'?1:n-1))%n;event('select');return}
  if(k!=='go')return;
  let i=s.choice;
  if(s.mode==='settings'){
   if(i===0)s.audio=!s.audio;else if(i===1)s.quiet=!s.quiet;else menu(s.from);
   event('select');return
  }
  if(s.mode==='rig'){
   const ability=options()[i];s.ranks[i]++;if(i===0)s.shields++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function crossing(r){
  let air=s.y>1.53;
  const gap=Math.abs(s.x-lane(r,air?r.high:r.low));
  const hit=Math.abs(s.x-lane(r,r.block))<2.26;
  if(gap<=2.25+s.ranks[0]*.36){
   const perfect=gap<.82;
   s.chain++;s.hits++;if(air)s.air++;else s.low++;
   if(perfect)s.perfect++;
   if(!air)s.oxygen=Math.min(3,s.oxygen+(perfect||s.ranks[0]===2?2:1));
   if(!air&&s.low%(s.ranks[0]===2?2:4)===0)s.shields=Math.min(3,s.shields+1);
   const points=((air?170+s.ranks[1]*40:85)+(perfect?40:0)+Math.min(7,s.chain)*15)*(r.treasure?2:1)*(s.t>=240?2:1);
   s.score+=points;s.stars+=air?2:1;
   event(air?'star':'bank',(perfect?'Bullseye  ':'')+(air?'Sky pearl':'Sea gate')+'  +'+points);
   if(air)s.boost=1.25;
  }else{
   s.misses++;
   if(hit&&s.shields){s.shields--;event('guard','Shield saved your streak')}
   else {s.chain=0;if(hit){s.hit=.53;s.slow=1.25}event('miss',hit?'Reef strike':air?'Jump through gold':'Steer through green')}
  }
  s.nr++;
  const upgrades=s.ranks[0]+s.ranks[1];
  if(upgrades<2&&s.stars>=[4,16][upgrades])menu('rig')
 }
 function step(dt,x){
  s.t+=dt;s.realm=Math.min(9,Math.floor(s.t/30));
  for(const k of ['hit','slow','boost','flash','cool'])s[k]=Math.max(0,s[k]-dt);
  s.fog=s.t<32?0:Math.max(0,Math.sin(s.t*.115+.6))**3;
  s.wind=s.t<10?0:(1.45+s.realm*.27)*Math.sin(s.t*.63+.7);
  s.speed=11+s.realm*.63+(s.boost?2.6:0)-(s.slow?5:0);
  s.dist+=dt*s.speed;
  const want=x*10.1+s.wind*(s.ranks[0]?.52:1)*(s.y>0?1.32:1);
  s.v+=(want-s.v)*(1-Math.exp(-dt*9));
  s.x=clamp(s.x+s.v*dt,-9,9);
  if(s.held)s.charge=clamp(s.charge+dt*(1.08+.29*s.ranks[1]),0,1);
  if(s.y>0){
   s.vy-=dt*19;s.y+=dt*s.vy;
   if(s.y<=0){s.y=0;s.vy=0;s.cool=.14;event('splash')}
  }
  let next=row(s.nr);
  if(next.z<=s.dist)crossing(next)
 }
 function tick(dt,x=0){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub,clamp(x,-1,1));rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,row,lane,tick}
}
