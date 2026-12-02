export const dock={width:100,height:66,bay:[10,26,32,42],hitch:12,halfL:5,halfW:3,limit:200};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t));
export const fresh=()=>({x:55,y:36,t:0,a:.30,v:0,tick:0,phase:'ready',last:''});
export const axle=s=>[s.x-dock.hitch*Math.cos(s.a),s.y-dock.hitch*Math.sin(s.a)];
function corners(x,y,a,h,w){
 const c=Math.cos(a),s=Math.sin(a);
 return [[h,w],[h,-w],[-h,-w],[-h,w]].map(([i,j])=>[x+i*c-j*s,y+i*s+j*c]);
}
export const trailer=s=>corners(...axle(s),s.a,dock.halfL,dock.halfW);
export const cart=s=>corners(s.x+3.5*Math.cos(s.t),s.y+3.5*Math.sin(s.t),s.t,3.5,2.9);
export function parked(s){
 const [xmin,ymin,xmax,ymax]=dock.bay;
 return trailer(s).every(([x,y])=>x>=xmin&&x<=xmax&&y>=ymin&&y<=ymax)&&Math.abs(angle(s.a))<.13&&Math.abs(s.v)<.03;
}
export function step(s,input={}){
 if(!['ready','running'].includes(s.phase)||s.phase==='ready'&&!input.start)return s;
 const axis=clamp(input.axis??0,-1,1),turn=clamp(input.turn??0,-1,1),v=input.brake?0:clamp(s.v*.72+axis*.38,-1.1,1.25);
 const t=angle(s.t+v*.084*turn),dx=v*Math.cos(t),dy=v*Math.sin(t);
 const a=angle(s.a+(-dx*Math.sin(s.a)+dy*Math.cos(s.a))/dock.hitch),tick=s.tick+1;
 const n={x:s.x+dx,y:s.y+dy,t,a,v,tick};
 const obstacle=([...cart(n),...trailer(n)]).some(([x,y])=>x<2||x>dock.width-2||y<2||y>dock.height-2||x<32&&(y<26||y>42));
 const last=obstacle?'rail':Math.abs(angle(t-a))>1.2?'jackknife':input.brake&&parked(n)?'parked':tick>=dock.limit?'timeout':'';
 return {...n,phase:last==='parked'?'won':last?'lost':'running',last};
}
