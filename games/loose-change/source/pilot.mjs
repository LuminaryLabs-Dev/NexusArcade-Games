import {clamp,ROADS} from './world.mjs';
export function pilot(r,s,role='A'){
 const q=r.sample(s.s,s.branch);
 const choice=q.d.links.find(x=>(role!=='A'||(q.i===0&&[0,1].includes(x.group)?(x.to==='bank'||x.to==='aircut'):true))&&x.from===s.branch&&s.s>=x.a-6.3&&s.s<x.a);
 let lane=0;
 if(choice&&role==='A'&&(q.i===0&&[0,1,2].includes(choice.group)||q.i===1&&choice.group===0))lane=Math.sign(ROADS.indexOf(choice.to)-ROADS.indexOf(choice.from));
 if(choice&&role==='C')lane=Math.sign(ROADS.indexOf(choice.to)-ROADS.indexOf(choice.from));
 if(role==='A'&&q.i===0)lane=s.s<105?1:s.s>118?-1:0;
 if(role==='A'&&q.i===1&&q.u<21)lane=-1;
 const b=q.d.turns[s.branch]?.find(t=>q.u>=t.start-.35&&q.u<t.exit);
 const drift=!!(b&&q.u<b.start+(b.end-b.start)*.75&&s.award!==b.id&&!(s.sat.mode==='returning'||s.sat.mode==='thrown'));
 let aim=drift?b.sign*.51:0;
 if(s.sat.mode==='returning')aim=s.sat.u;
 let x=clamp((aim-s.u)*1.09-s.du*.28+q.curvature*s.v*s.v*.034,-.94,.94);
 if(drift)x=b.sign>0?Math.max(.31,x):Math.min(-.31,x);
 const cast=role==='B'&&s.branch==='main'&&q.u>31&&q.u<34&&s.sat.mode==='docked'&&!s.sat.seen;
 const catching=s.sat.mode==='returning'&&s.sat.s-s.s<3.1;
 const boost=s.reserve>=.30&&s.boost<=0&&(role==='B'?q.i===0&&q.u>=82:role==='A'&&s.branch==='aircut'&&q.u>=89&&q.u<94);
 return {launch:s.phase==='ready'&&(!s.hasLaunched||role==='C'),steer:x,drive:true,drift,boost,throw:cast,catch:catching,route:lane};
}
