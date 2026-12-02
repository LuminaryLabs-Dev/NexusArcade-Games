export const maxTicks=260,limit=1.2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(a,n)=>(a%n+n)%n;
const wet=(a,o)=>{const p=mod(a+o,180);return p>55&&p<96;};
export const surface=s=>({me:wet(s.theta,0),op:wet(s.theta,60)});
export const fresh=()=>({phase:'ready',tick:0,theta:0,omega:0,me:0,op:0,opDrive:0,air:0,cool:0,last:''});
export function step(s,input={}){
 if(!['ready','rolling'].includes(s.phase)||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,air=s.cool===0&&input.hop?8:Math.max(0,s.air-1),cool=air===8?30:Math.max(0,s.cool-1),crouch=input.crouch&&!air;
 const d=air?0:clamp(input.dir??0,-1,1)*(crouch?.35:1),wetNow=surface(s);
 const opDrive=tick%7===1?-Math.sign(Math.abs(s.op)>.07?s.op:s.omega):s.opDrive;
 const omega=clamp((s.omega+d*(wetNow.me?.72:1)*.24+opDrive*(wetNow.op?.68:1)*.13+.06*Math.sin(tick*.12))*(crouch?.87:.93),-4,4);
 const theta=mod(s.theta+omega*6,360);
 const me=air?s.me*.89:s.me*(crouch?.78:.93)+omega*(wetNow.me?.062*1.38:.062)+d*.035+(s.air===1?omega*.065:0);
 const op=s.op*.93+omega*(wetNow.op?.062*1.54:.062)+opDrive*.114;
 const mine=Math.abs(me)>limit,theirs=Math.abs(op)>limit;
 const last=mine&&theirs?'both':mine?'player':theirs?'rival':tick>=maxTicks?'timer':'';
 return {phase:last==='rival'?'won':last==='player'?'lost':last?'draw':'rolling',tick,theta,omega,me,op,opDrive,air,cool,last};
}
