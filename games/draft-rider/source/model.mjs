export const line=109, rough=[42,59], leadLane=1;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const initial=()=>({x:-4,lead:0,lane:1,energy:12,tick:0,draft:false,hit:false,phase:'ready',speed:0});
export function step(s,{move=0,sprint=false}={}){
 if(s.phase==='won'||s.phase==='lost')return s;
 const lane=clamp(s.lane+Math.sign(move),0,2),gap=s.lead-s.x;
 const draft=lane===leadLane&&gap>=1.1&&gap<8.1;
 const hit=lane===1&&s.x>=rough[0]&&s.x<rough[1], canSprint=sprint&&s.energy>=1.25;
 const speed=(canSprint?1.91:draft?1.105:s.energy>0?.98:.72)*(hit?.59:1);
 const lead=s.lead+1.1,x=draft?Math.min(s.x+speed,lead-1.1):s.x+speed;
 const energy=clamp(s.energy+(canSprint?-1.22:draft?.49:-.18)-(hit?.17:0),0,24);
 return {x,lead,lane,energy,hit,tick:s.tick+1,draft,speed,phase:x>=line&&(lead<line||(line-s.x)/(x-s.x)<(line-s.lead)/(lead-s.lead))?'won':lead>=line?'lost':'running'};
}
