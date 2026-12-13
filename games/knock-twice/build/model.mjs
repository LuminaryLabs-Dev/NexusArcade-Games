export const rows=['A','B','C','D','E'];
export const initial=()=>({panel:0,height:'high',left:5,phase:'ready',last:'',marks:{},pulses:[]});
export function echo(panel,height){
 if(panel===1)return [0,120];
 if(panel===3)return [0,height==='high'?120:290];
 return [0];
}
export function action(s,id){
 if(!['ready','running'].includes(s.phase))return s;
 if(id==='left'||id==='right')return {...s,panel:Math.max(0,Math.min(rows.length-1,s.panel+(id==='left'?-1:1)))};
 if(id==='high'||id==='low')return {...s,height:id};
 if(id==='mark')return {...s,phase:s.panel===3?'won':'lost',last:s.panel===3?'open':'wrong'};
 if(id!=='knock')return s;
 if(!s.left)return {...s,phase:'lost',last:'out'};
 const pulses=echo(s.panel,s.height);
 return {...s,phase:'running',last:'tap',left:s.left-1,marks:{...s.marks,[s.panel+':'+s.height]:pulses},pulses};
}
