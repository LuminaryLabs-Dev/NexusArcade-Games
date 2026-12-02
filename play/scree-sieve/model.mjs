export const maxPulses=9;
export const fresh=()=>({dir:0,pulses:0,phase:'ready',last:'',grains:[
 {kind:'fine',deck:'top',x:-1},{kind:'grit',deck:'top',x:-2},{kind:'coarse',deck:'top',x:1}
]});
const crossed=(a,b)=>Math.min(a,b)<=0&&Math.max(a,b)>=0;
export function advance(s,k){
 if(s.phase!=='ready')return s;
 if(['left','level','right'].includes(k))return {...s,dir:{left:-1,level:0,right:1}[k],last:''};
 if(k!=='tap'&&k!=='knock')return s;
 const hard=k==='knock',pulses=s.pulses+1;
 if(hard&&s.grains.some(g=>g.deck==='top'&&g.kind==='fine')&&s.grains.some(g=>g.deck==='top'&&g.kind==='coarse')){
  return {...s,pulses,phase:'lost',last:'crushed'};
 }
 let contaminated=false;
 const grains=s.grains.map(g=>{
  if(g.deck==='bin')return g;
  const x=g.x+s.dir*(g.kind==='coarse'?(hard?2:0):hard?2:1);
  if(g.deck==='top'&&g.kind!=='coarse'&&crossed(g.x,x))return {...g,deck:'lower',x:0};
  if(g.deck==='lower'&&g.kind==='fine'&&crossed(g.x,x))return {...g,deck:'bin',x:0};
  if(Math.abs(x)>2){
   const rightBin=g.kind==='grit'&&g.deck==='lower'&&x>2;
   const leftBin=g.kind==='coarse'&&g.deck==='top'&&x< -2;
   if(rightBin||leftBin)return {...g,deck:'bin',x:Math.sign(x)*3};
   contaminated=true;return {...g,deck:'spill',x:Math.sign(x)*3};
  }
  return {...g,x};
 });
 const won=grains.every(g=>g.deck==='bin');
 const last=contaminated?'spill':won?'sorted':pulses>=maxPulses?'empty':k;
 return {...s,grains,pulses,last,phase:won?'won':['spill','empty'].includes(last)?'lost':'ready'};
}
