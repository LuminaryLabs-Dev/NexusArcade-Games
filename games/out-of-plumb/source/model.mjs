export const initial=()=>({left:.12,right:.12,x:.26,v:0,tick:0,phase:'ready',result:''});
export const shelf=.74;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function step(s,{left=0,right=0}={}){
 if(!['ready','running'].includes(s.phase))return s;
 const l=clamp(s.left+clamp(left,-1,1)*.014,.08,1.07),r=clamp(s.right+clamp(right,-1,1)*.014,.08,1.07);
 const slope=l-r,v=clamp((s.v+slope*.0055)*.976,-.061,.061), x=s.x+v,tick=s.tick+1;
 const y=l+(r-l)*clamp(x,0,1);
 let phase='running',result='';
 if(y>.87&&x>=.49&&x<=.64){phase='lost';result='crossbeam';}
 else if(x>=1){const catchable=Math.abs(r-shelf)<.055&&v<.040;phase=catchable?'won':'lost';result=catchable?'shelf':r<shelf?'low':'overshoot';}
 else if(x<0){phase='lost';result='back-drop';}
 else if(tick>=270){phase='lost';result='shift-ended';}
 return {left:l,right:r,x,v,tick,phase,result};
}
