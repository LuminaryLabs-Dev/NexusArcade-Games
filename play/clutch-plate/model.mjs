const mod=(n,m)=>((n%m)+m)%m;
export const teeth=12, tickMs=235, limit=100, jobs=[{i:8,o:8,rate:1,name:'Copper blank'},{i:2,o:9,rate:2,name:'Blue collar'},{i:0,o:9,rate:3,name:'Fast face'}];
export const fresh=()=>({phase:'ready',outer:jobs[0].o,inner:jobs[0].i,job:0,tick:0,stall:0,note:'',misses:0,holds:0});
export const aligned=s=>s.outer===0&&s.inner===0&&!s.stall;
export function step(s,input={}){
 if(input.reset)return fresh();
 if(input.start&&s.phase==='ready')return {...s,phase:'running'};
 if(s.phase!=='running')return s;
 let n={...s,tick:s.tick+1,note:'',holds:s.holds+ +(!!input.clutch)};
 if(s.stall){n.stall=s.stall-1;}
 else if(input.seat){
  if(aligned(s)){
   n.job=s.job+1;n.note='Seated.';
   if(n.job===jobs.length)n.phase='won';
   else{n.outer=jobs[n.job].o;n.inner=jobs[n.job].i;}
  }else{n.misses++;n.stall=3;n.note='The pin hit the rim.';}
 }else{
  n.outer=mod(s.outer+ +(!input.clutch),teeth);
  n.inner=mod(s.inner+jobs[s.job].rate,teeth);
 }
 if(n.phase!=='won'&&n.tick>=limit)n.phase='lost';
 return n;
}
