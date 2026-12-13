export function forage(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function init(){
  Object.assign(s,{x:0,z:0,vx:0,vz:0,dx:1,dz:0,t:0,rest:0,wall:0,score:0,bag:[],sunbag:[],trips:0,sets:0,lost:0,dashes:0,
    flash:0,boost:0,hit:0,ranks:[0,0],cool:0,events:[],burst:0,focus:0,clouds:[],
    flowers:cfg.flowers.map(([x,z,type])=>({x,z,type,rest:0}))});
  menu('run');event('start','Fly right to the gilded daisy')
 }
 init();menu('title');s.events.length=0;
 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Fly again','Exit to title'];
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
   if(k==='go'&&!s.cool){
    s.boost=.29;s.cool=3.4-s.ranks[1]*.9;s.dashes++;event('lift','Dash • Rainproof')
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
   const ability=options()[i];s.ranks[i]++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function capacity(){return 3+s.ranks[0]}
 function worth(){
  const count=s.bag.length;
  const kinds=new Set(s.bag).size;
  const bonus=kinds===3?220:kinds===1&&count>=3?340:0;
  const raw=count*60+count*count*14+bonus+80*s.focus;
  return {bonus,points:Math.round(raw*(s.ranks[0]===2?1.25:1))*(s.t>=240?2:1)}
 }
 function step(dt,x,z){
  s.t+=dt;
  for(const k of ['flash','hit','boost','cool','burst'])s[k]=Math.max(0,s[k]-dt);
  const len=Math.hypot(x,z);
  if(len>.03){s.dx=x/len;s.dz=z/len}
  const speed=s.boost?17:5.8+.8*s.ranks[1]-.17*s.bag.length;
  const a=1-Math.exp(-dt*(s.boost?35:14));
  s.vx+=(speed*(s.boost?s.dx:x/Math.max(1,len))-s.vx)*a;
  s.vz+=(speed*(s.boost?s.dz:z/Math.max(1,len))-s.vz)*a;
  s.x=clamp(s.x+dt*s.vx,-13,13);s.z=clamp(s.z+dt*s.vz,-6.2,6.2);
  const home=Math.hypot(s.x,s.z)<1.55;
  const sun=Math.floor(s.t/12)*7%12;
  for(const [i,f] of s.flowers.entries()){
   f.rest=Math.max(0,f.rest-dt);
   if(!f.rest&&s.bag.length<capacity()&&Math.hypot(s.x-f.x,s.z-f.z)<1.16+.08*s.ranks[0]){
    f.rest=9;s.bag.push(f.type);s.sunbag.push(i===sun);
    if(i===sun){s.focus++;if(s.ranks[1]===2)s.cool=0}
    event(i===sun?'star':'bank',(i===sun?'Sunlit ':'')+cfg.names[f.type]+(s.bag.length===capacity()?' • Fly home!':''))
   }
  }
  if(home&&s.bag.length){
   const {bonus,points}=worth();
   s.score+=points;s.trips++;s.burst=1;s.cool=0;
   if(bonus)s.sets++;
   s.bag=[];s.sunbag=[];s.focus=0;
   event('upgrade',(bonus===340?'Pure honey':bonus?'Bouquet':'Honey')+' +'+points);
   if(s.trips===3||s.trips===7)menu('rig')
  }
  const count=s.t<16?0:s.t<100?1:s.t<240?2:3;
  for(let i=0;i<count;i++){
   const q=s.t*(.19+.025*i)+i*2.09;
   const c=s.clouds[i]??={};
   c.x=10.6*Math.cos(q);c.z=4.7*Math.sin(q*(i===0?1:1.6));
   if(!home&&s.bag.length&&!s.boost&&!s.hit&&Math.hypot(s.x-c.x,s.z-c.z)<1.45){
    s.bag.pop();if(s.sunbag.pop())s.focus--;s.hit=1.8;s.lost++;
    event('miss','Rain washed off one • Dash through')
   }
  }
  if(s.t>=240&&s.t-dt<240)event('star','Golden hour • Double honey')
 }

 function tick(dt,x=0,z=0){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub,x,z);rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,capacity,worth,tick,cfg}
}
