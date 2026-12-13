const goals=[2,4,6], g=.24, releaseHeight=38;
const throws={low:{up:3.5,rebound:.69,band:[7,24]},high:{up:5.9,rebound:.67,band:[16,28]}};
export const pop=mask=>Array.from({length:6},(_,i)=>Number(!!(mask&(1<<i)))).reduce((a,b)=>a+b,0);
export const fresh=()=>({phase:'ready',turn:0,mode:'low',tick:0,h:releaseHeight,v:0,bounced:false,mask:0,lastPick:-99,reason:''});
export const needed=s=>goals[s.turn]??6;
export const choose=(s,mode)=>s.phase==='ready'&&Object.hasOwn(throws,mode)?{...s,mode}:s;
export const band=s=>throws[s.mode].band;
export const canCatch=s=>s.phase==='flight'&&s.bounced&&s.v<0&&s.h>=band(s)[0]&&s.h<=band(s)[1];
export const canPick=s=>s.phase==='flight'&&s.tick>=4&&s.tick-s.lastPick>=7&&pop(s.mask)<needed(s);
export function pick(s,i){
 if(!Number.isInteger(i)||i<0||i>5||!canPick(s)||s.mask&(1<<i))return s;
 return {...s,mask:s.mask|(1<<i),lastPick:s.tick};
}
const lose=(s,reason)=>({...s,phase:'lost',reason});
export function tossCatch(s){
 if(s.phase==='ready')return {...s,phase:'flight',v:throws[s.mode].up};
 if(s.phase!=='flight')return s;
 if(!canCatch(s))return lose(s,'early');
 if(pop(s.mask)!==needed(s))return lose(s,'underfilled');
 if(s.turn===2)return {...s,phase:'won',reason:'caught'};
 return {...fresh(),turn:s.turn+1,mode:s.mode,reason:'caught'};
}
export function step(s){
 if(s.phase!=='flight')return s;
 let {h,v,bounced}=s;v-=g;h+=v;
 if(h<=0&&!bounced){h=0;v=-v*throws[s.mode].rebound;bounced=true;}
 const n={...s,tick:s.tick+1,h,v,bounced};
 return bounced&&v<0&&h<band(s)[0]?lose(n,'late'):n;
}
