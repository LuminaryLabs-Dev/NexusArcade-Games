import {L,clamp,ROADS,section} from './world.mjs';
export const DT=1/60;
const sat=id=>({id,mode:'docked',s:0,u:0,v:0,branch:'main',station:null,seen:null});
export const initial=(checkpoint=0,id='satellite-01')=>({tick:0,phase:'ready',timer:0,s:checkpoint,u:0,v:0,du:0,branch:'main',previousRoad:null,y:0,vy:0,reserve:0,boost:0,combo:0,age:100,hold:0,bend:null,award:null,forkIntent:0,catchOpen:0,checkpoint,sat:sat(id),hasLaunched:false,lastImpact:0,events:[]});
export function step(r,s,i={}){
 const a={...s,sat:{...s.sat},tick:s.tick+1,events:[]},emit=(kind,extra={})=>a.events.push({kind,tick:a.tick,id:a.tick+':'+a.events.length,s:a.s,u:a.u,...extra});
 let q=r.sample(a.s,a.branch);
 const reset=()=>{
  const saved=a.sat.id;
  Object.assign(a,initial(a.checkpoint),{tick:a.tick,hasLaunched:true});
  a.sat.id=saved;
  emit('ready');
 };
 if(a.phase==='ready'){
  if(i.launch){a.phase='racing';a.v=8;a.hasLaunched=true;emit('launch');}
  return a;
 }
 if(a.phase==='fall'||a.phase==='cooldown'){
  a.timer--;
  if(a.phase==='fall'){a.vy-=12*DT;a.y+=a.vy*DT;}
  if(a.timer<=0){if(a.phase==='fall'){a.phase='cooldown';a.timer=18;}else reset();}
  return a;
 }
 const fall=(why)=>{a.phase='fall';a.timer=28;a.vy=Math.min(a.vy,-2);a.reserve=0;a.boost=0;a.combo=0;emit('fall',{why});};
 const steer=clamp(i.steer??0,-1,1);
 a.catchOpen=i.catch?17:Math.max(0,a.catchOpen-1);
 a.age+=DT;if(a.age>3.7)a.combo=0;
 if(i.boost&&a.reserve>=.30&&a.boost<.16&&a.phase==='racing'){
  a.reserve-=.30;a.boost=1.48;a.v=Math.min(24,a.v+5.9);emit('spend',{reserve:a.reserve,v:a.v});
 }
 const bend=q.d.turns[a.branch]?.find(b=>q.u>=b.start-.35&&q.u<=b.exit)??null;
 if(a.bend!==bend?.id){a.hold=0;a.bend=bend?.id??null;}
 const drifting=!!(bend&&i.drift&&steer*bend.sign>.18&&a.v>8.1&&a.phase==='racing'&&q.u<=bend.end+.36);
 const ratio=bend?(q.u-bend.start)/(bend.end-bend.start):0;
 if(drifting)a.hold+=DT;
 if(bend&&ratio>=.71&&q.u<bend.exit&&a.hold>=.19&&a.award!==bend.id&&!i.drift&&Math.abs(a.u)<q.w-.50&&Math.abs(a.du)<3.2){
  a.combo=Math.min(5,a.combo+1);a.age=0;a.reserve=Math.min(1,a.reserve+.31+(a.combo-1)*.084);a.award=bend.id;a.hold=0;
  emit('drift',{combo:a.combo,reserve:a.reserve,bend:bend.id,v:a.v});
 }else if(!i.drift&&ratio<.71)a.hold=0;
 a.boost=Math.max(0,a.boost-DT);
 const technical=a.branch==='switch'||a.branch==='low'&&q.u>=45&&q.u<80;
 const drag=i.brake?6.7:a.boost>0?22.4:technical?11.6:i.drive?15.2:13.4;
 if(a.phase!=='air')a.v=clamp(a.v+(drag-a.v)*DT*2.7,5,24);
 else a.v*=1-DT*.025;
 const oldS=a.s;
 const connection=ROADS.includes(a.branch)?r.options(a.s,a.branch).find(x=>Math.sign(ROADS.indexOf(x.to)-ROADS.indexOf(x.from))===Math.sign(i.route??0)):null;
 if(connection&&a.phase==='racing')a.forkIntent=connection.id;
 if(typeof a.forkIntent==='string'&&a.s>r.link(a.forkIntent).a+1)a.forkIntent=0;
 if(a.phase==='air'){
  a.du=clamp(a.du+steer*DT*3,-2.5,2.5);a.u+=a.du*DT;a.vy-=10.4*DT;a.y+=a.vy*DT;
 }else{
  a.du=clamp(a.du+(steer*(drifting?12.4:10.9)-q.curvature*a.v*a.v*.32-a.u*(drifting?3.2:4.2)-a.du*5.2)*DT,-5.2,5.2);
  a.u+=a.du*DT;
  const edge=q.w-.25,side=Math.sign(a.u);
  if(Math.abs(a.u)>edge){
   const hit=Math.abs(a.du);a.u=side*(edge-.01);a.du=-side*Math.max(.24,hit*.42);
   a.v=Math.max(5.1,a.v-.52-hit*.65);a.combo=0;a.hold=0;a.boost=0;
   if(a.tick-a.lastImpact>10){a.lastImpact=a.tick;emit('scrape',{hit,side});}
  }
  a.y=section(q,a.u)[1];
 }
 a.s+=a.v*DT/q.speed;
 let next=r.sample(a.s,a.branch);
 const entry=typeof a.forkIntent==='string'?r.link(a.forkIntent):null;
 if(entry?.from===a.branch&&a.phase==='racing'&&oldS<=entry.a&&a.s>=entry.a&&Math.abs(a.u)<q.w-.46){
  a.branch=entry.id;a.forkIntent=0;emit('transfer',{connector:entry.id,from:entry.from,to:entry.to});next=r.sample(a.s,a.branch);
 }
 const riding=r.link(a.branch);
 if(riding&&a.s>=riding.b){a.previousRoad=riding.id;a.branch=riding.to;emit('road',{road:a.branch,connector:riding.id});next=r.sample(a.s,a.branch);}
 if(a.phase==='racing'&&next.void){
  a.phase='air';a.y=section(q,a.u)[1]+.045;a.vy=4.9;emit('takeoff',{v:a.v,type:'flight'});
 }
 const deck=section(next,a.u)[1];
 if(a.phase==='air'){
  if(!next.void&&a.vy<0&&a.y<=deck+.045&&a.y>=deck-.45&&Math.abs(a.u)<next.w-.13){a.phase='racing';a.y=deck;a.vy=0;emit('land',{v:a.v});}
  else if(a.y<deck-.59||Math.abs(a.u)>next.w+.93){fall('missed-landing');return a;}
 }else a.y=deck;
 if(next.i!==q.i){a.checkpoint=next.i*L;emit('seam',{chunk:next.i,theme:next.d.theme});}
 const p=a.sat;
 if(i.throw&&p.mode==='docked'&&a.phase==='racing'&&['main','switch'].includes(a.branch)){
  p.mode='thrown';p.s=a.s+.54;p.u=a.u;p.v=a.v+17;p.branch=a.branch;p.seen=null;
  const d=next.d;
  p.station=next.i*L+d.returnAt;
  if(p.station-p.s<5)p.station=null;
  p.targetU=d.sign*.82;p.expire=a.tick+210;emit('throw',{actor:p.id});
 }
 if(p.mode==='thrown'||p.mode==='returning'){
  const prev=p.s;if(p.mode==='thrown'&&p.station!==null)p.u+=(p.targetU-p.u)*.155;p.s+=p.v*DT/Math.max(1,r.sample(p.s,p.branch).speed);
  if(p.mode==='thrown'&&p.station!==null&&prev<p.station&&p.s>=p.station&&Math.abs(p.u-p.targetU)<.31){
   p.s=p.station;p.mode='returning';p.v=-7.5;p.seen='return';emit('deflect',{actor:p.id,at:p.s});
  }
  if(p.mode==='returning'&&a.catchOpen>0&&a.branch===p.branch&&prev>=a.s-.9&&p.s<=a.s+.85&&Math.abs(a.u-p.u)<1.10){
   p.mode='docked';a.catchOpen=0;emit('catch',{actor:p.id,reserve:a.reserve});
  }else if((p.mode==='returning'&&p.s<a.s-2.6)||a.tick>p.expire){
   p.mode='missed';p.recoverAt=next.i*L+next.d.dockAt;
   if(p.recoverAt<a.s+.3){const following=r.chunk(next.i+1);p.recoverAt=following.id*L+following.dockAt;}
   emit('satellite-missed',{actor:p.id,recoverAt:p.recoverAt});
  }
 }
 if(p.mode==='missed'&&a.branch===p.branch&&oldS<p.recoverAt&&a.s>=p.recoverAt){
  p.mode='docked';emit('recover',{actor:p.id});
 }
 return a;
}
