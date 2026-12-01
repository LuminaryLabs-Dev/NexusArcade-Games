const cuts=[{axis:0,noise:1,mask:0},{axis:1,noise:2,mask:1},{axis:2,noise:0,mask:2}];
export const fresh=()=>({lamp:0,screen:0,film:4,record:0,phase:'survey',last:'none'});
export const direction=(s,n)=>s.phase==='survey'?{...s,lamp:(s.lamp+n+6)%6}:s;
export const moveScreen=(s,n)=>s.phase==='survey'?{...s,screen:(s.screen+n+3)%3}:s;
export function examine(s){
 const at=s.lamp%3,c=cuts[at], traced=s.screen!==c.mask;
 const falseShadow=s.screen!==c.noise;
 return {cut:at,traced,falseShadow,known:!!(s.record&(1<<at))};
}
export function capture(s){
 if(s.phase!=='survey')return s;
 const q=examine(s),film=s.film-1,clean=q.traced&&!q.falseShadow&&!q.known;
 const record=clean?s.record|(1<<q.cut):s.record;
 const last=!q.traced?'masked':q.falseShadow?'shadow':q.known?'duplicate':'recorded';
 return {...s,film,record,last,phase:record===7?'won':film===0?'lost':'survey'};
}
