export const names=['Width','Height','Depth'];
export const gauges=[
 {label:'Letter slot',axes:[[0,3,4],[1,7,8]]},
 {label:'End frame',axes:[[1,4,5],[2,7,8]]},
 {label:'Return chute',axes:[[0,8,9],[2,4,5]]}
];
export const cap=18,burst=9;
export const fresh=()=>({dims:[7,5,6],face:0,stage:0,beats:0,phase:'ready',last:'',faults:[]});
export function face(s,i){return s.phase==='ready'&&Number.isInteger(i)&&i>=0&&i<3?{...s,face:i,last:'',faults:[]}:s;}
export function fits(s){
 const gauge=gauges[s.stage];
 return gauge.axes.flatMap(([i,a,b])=>s.dims[i]<a?[{i,kind:'thin'}]:s.dims[i]>b?[{i,kind:'wide'}]:[]);
}
export function breathe(s){
 if(s.phase!=='ready')return s;
 const dims=s.dims.map((v,i)=>s.face===i?Math.max(2,v-2):v+1),beats=s.beats+1;
 const phase=dims.some(v=>v>burst)?'burst':beats>=cap?'late':'ready';
 return {...s,dims,beats,phase,last:'breathed',faults:[]};
}
export function slide(s){
 if(s.phase!=='ready')return s;
 const faults=fits(s);
 if(faults.length)return {...s,last:'blocked',faults};
 const stage=s.stage+1;
 return {...s,stage:Math.min(stage,gauges.length-1),phase:stage===gauges.length?'won':'ready',last:'passed',faults:[]};
}
