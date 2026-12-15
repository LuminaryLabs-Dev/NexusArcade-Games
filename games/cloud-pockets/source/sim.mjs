export const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const mod=(n,m)=>((n%m)+m)%m;
export const rainRadius=s=>1.28+s.powers[1]*.56;
export function rainAim(s,axis=0){
 const [left,right]=s.water;
 if(!left&&!right)return null;
 const preferred=axis?Number(axis>0):Number(right>left||(left===right&&s.vx>0));
 const side=s.water[preferred]?preferred:1-preferred;
 return {side,x:s.x+(side?1:-1)*1.04};
}
export function mechanic(isOrbit){
 return ({saved})=>{
 let s=saved||initial();
 function initial(){
  return {mode:'intro',frames:0,menu:0,score:0,stage:1,hp:5,combo:0,charge:0,choice:0,powers:[0,0],sound:true,quiet:false,lease:7200,seq:0,seed:418,notes:[],x:0,vx:0,water:[3,3],flames:[0,0,0,0,0],drops:[],rain:[],blocked:0,goal:0,rings:[],selected:0,center:0,anim:0}
 }
 function rand(n){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return Math.floor((s.seed/4294967296)*n)}
 function note(text,kind=0){s.notes=[{text,kind,seq:++s.seq,at:s.frames}]}
 function target(i,k){return mod(i+s.stage+k,3)}
 function puzzle(){
   s.center=rand(3);s.selected=0;s.moves=0;s.rings=[];
   for(let i=0;i<3;i++){
    const offset=[1,2,4,5][rand(4)];const faces=Array.from({length:6},(_,k)=>target(i,k));
    if(i===s.stage%3&&s.stage>1){
      const missing=rand(6);s.center=faces[missing];faces[missing]=(s.center+1)%3;
    }
    s.rings.push({faces,offset,angle:offset,turn:0})
   }
   s.ban=(s.center+2)%3;
 }
 function reset(){s={...initial(),sound:s.sound,quiet:s.quiet,mode:'run'};if(isOrbit)puzzle()}
 function score(pts){s.combo=Math.min(20,s.combo+1);s.score+=Math.round(pts*(1+s.combo/12))}
 function hurt(why){
  s.combo=0;
  if(s.blocked>0){s.blocked--;note('Shield absorbed',1);return}
  s.hp--;note(why,-1);if(!s.hp)s.mode='results'
 }
 function complete(){
  score(isOrbit?260+s.powers[1]*90:185);
  s.stage++;note(isOrbit?'Clockwork aligned':'Valley restored',1);
  if(isOrbit)puzzle();
  if([2,4,7,11].includes(s.stage)){s.mode='upgrade';s.choice=0}
 }
 function orbit(input){
  for(const ring of s.rings){ring.angle+=(ring.offset-ring.angle)*.24}
  if(input.row)s.selected=mod(s.selected+input.row,3);
  let r=s.rings[s.selected];
  if(input.turn){
    r.offset+=input.turn;s.moves++;note(input.turn<0?'Counterclockwise':'Clockwise')
  }
  if(input.act){
   const k=mod(-r.offset,6);
   if(r.faces[k]===s.ban){hurt('Forbidden center');return}
   ;[s.center,r.faces[k]]=[r.faces[k],s.center];s.moves++;note('Center swapped',1)
  }
  s.goal=0;
  for(const [i,ring] of s.rings.entries())for(let k=0;k<6;k++){
    if(ring.faces[mod(k-ring.offset,6)]===target(i,k))s.goal++
  }
  if(s.goal===18){complete();return}
  if(s.moves>25+4*s.powers[0]){s.moves=0;hurt('Gear overheated')}
 }
 function weather(input){
  s.vx=(s.vx+input.axis*.016)*.86;
  s.x=clamp(s.x+s.vx,-4.9,4.9);
  const span=1.18+.13*s.powers[0];
  if(input.act){
   const aim=rainAim(s,input.axis);
   if(aim){
    s.water[aim.side]--;s.rain.push({...aim,y:1.52});note(aim.side?'Right wing rain':'Left wing rain')
   }else note('Catch an ember')
  }
  if(s.frames%Math.max(24,72-4*s.stage)===1){
   const i=rand(5);s.drops.push({i,x:(i-2)*2.15,y:5.1,spd:.027+Math.min(.034,.002*s.stage)+rand(9)*.001})
  }
  s.drops=s.drops.filter(e=>{
    e.y-=e.spd;
    const dx=e.x-s.x;
    if(e.y<=1.95&&e.y>=1.57&&Math.abs(dx)>.35&&Math.abs(Math.abs(dx)-1.04)<span*.59){
      const side=Number(dx>0);s.water[side]=Math.min(4,s.water[side]+1);score(30);note('Caught  + water',1);s.goal++;return false
    }
    if(e.y<-.76){s.flames[e.i]++;s.combo=0;
      if(s.flames[e.i]>=3){s.flames[e.i]=0;hurt('Crown burned')}
      else note('Tree on fire',-1);return false}
    return true
  });
  s.rain=s.rain.filter(e=>{
    e.y-=.091;if(e.y>-.65)return true;
    let hits=0;
    s.flames.forEach((f,i)=>{if(f>0&&Math.abs(e.x-(i-2)*2.15)<rainRadius(s)){s.flames[i]=0;hits++}});
    if(hits){score(90*hits);s.goal+=2*hits;note('Rain rescue',1)}
    return false
  });
  if(s.goal>=9){s.goal-=9;complete()}
 }
 const snapshot=()=>structuredClone(s);
 function step(input){
  const i={axis:0,...input};
  if(i.debit&&['run','pause','upgrade'].includes(s.mode)){
   s.lease=Math.max(0,s.lease-i.debit);
   if(!s.lease){s.mode='results';s.menu=0;return snapshot()}
  }
  if(i.mute)s.sound=!s.sound;
  if(i.restart){reset();return snapshot()}
  if(s.mode==='pause'||s.mode==='settings'&&s.back==='pause'){
   if(--s.lease<=0){s.mode='results';s.menu=0;return snapshot()}
  }
  if(i.pause&&['run','pause'].includes(s.mode)){s.mode=s.mode==='run'?'pause':'run';s.menu=0;return snapshot()}
  if(['intro','pause','settings','results'].includes(s.mode)){
   const count=s.mode==='pause'?4:s.mode==='settings'?3:2;
   if(i.row||i.turn)s.menu=mod(s.menu+(i.row||i.turn),count);
   if(i.act){
     if(s.mode==='settings'){if(!s.menu)s.sound=!s.sound;else if(s.menu===1)s.quiet=!s.quiet;else{s.mode=s.back;s.menu=0}}
     else if(s.menu===1){s.back=s.mode;s.mode='settings';s.menu=0}
     else if(s.mode==='pause'&&s.menu===3){s.mode='intro';s.menu=0}
     else if(s.mode==='pause'&&!s.menu)s.mode='run';
     else reset()
   }
   return snapshot()
  }
  if(s.mode==='upgrade'){
   if(i.turn||i.row)s.choice=1-s.choice;
   if(i.act){s.powers[s.choice]++;s.blocked+=Number(!s.choice);s.mode='run';note('Upgrade installed',1)}
   else if(--s.lease<=0)s.mode='results';
   return snapshot()
  }
  s.frames++;
  if(isOrbit)orbit(i);else weather(i);
  if(s.mode==='results')s.menu=0;
  if(s.frames>=18000){s.mode='results';s.menu=0}
  return snapshot()
 }
 return {step,save:snapshot,snapshot}
 }
}
