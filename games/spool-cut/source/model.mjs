export const eyelets=[[33,22],[64,43]],spool=[7,32],clasp=[95,32],endX=101;
export const tickMS=150,breakAt=5.8;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const fresh=()=>({x:7,y:32,tick:0,anchors:[],rest:5,length:0,strain:-5,phase:'ready',last:'',feed:false});
export const cable=(s)=>[spool,...s.anchors.map(i=>eyelets[i]),[s.x,s.y]];
export function measure(pts){let n=0;for(let i=1;i<pts.length;i++)n+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return n;}
export function step(s,input={}){
 if(s.phase==='ready'&&!input.start||!['ready','running'].includes(s.phase))return s;
 const x=s.x+1,y=clamp(s.y+clamp(input.dy??0,-1,1)*1.35,11,56),feed=!!input.feed,rest=s.rest+(feed?1.65:.70),tick=s.tick+1;
 let anchors=s.anchors,length=measure(cable({x,y,anchors})),strain=length-rest,last='';
 if(strain>breakAt)last='break';
 const i=eyelets.findIndex(([ex])=>x===ex);
 if(i>=0&&!last){
  if(Math.abs(y-eyelets[i][1])>4)last='miss';
  else if(strain<.25)last='slack';
  else if(strain>4.9)last='overpull';
  else{anchors=[...anchors,i];length=measure(cable({x,y,anchors}));strain=length-rest;if(strain>breakAt)last='break';}
 }
 if(input.cut&&!last)last=anchors.length===2&&Math.abs(x-clasp[0])<=4&&Math.abs(y-clasp[1])<=6?(strain<.25?'cut-slack':strain>4.9?'overpull':'seam'):'early';
 if(!last&&x>=endX)last='uncut';
 return{x,y,tick,anchors,rest,length,strain,last,feed,phase:last==='seam'?'won':last?'lost':'running'};
}
