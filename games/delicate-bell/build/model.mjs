export const slopes=[3,0,-3,4,-3,0],maxActions=9;
export const fresh=()=>({at:0,actions:0,head:0,swing:0,rings:0,phase:'ready',last:''});
export function predict(s){
 if(s.phase!=='ready')return null;
 const swing=Math.trunc(s.swing*.6)+slopes[s.at]+s.head;
 return {swing,ring:Math.abs(swing)>2};
}
export function advance(s,k){
 if(s.phase!=='ready')return s;
 if(k==='up'||k==='down')return {...s,head:Math.max(-2,Math.min(2,s.head+(k==='up'?1:-1)))};
 if(k!=='step'&&k!=='wait')return s;
 const p=k==='step'?predict(s):{swing:s.swing-Math.sign(s.swing)*Math.min(2,Math.abs(s.swing)),ring:false};
 const at=s.at+Number(k==='step'),actions=s.actions+1,rings=s.rings+Number(p.ring);
 const last=rings>=3?'woke':at===slopes.length?'home':actions>=maxActions?'tired':p.ring?'ring':k;
 return {at,actions,rings,head:s.head,swing:p.swing,phase:last==='home'?'won':['woke','tired'].includes(last)?'lost':'ready',last};
}
