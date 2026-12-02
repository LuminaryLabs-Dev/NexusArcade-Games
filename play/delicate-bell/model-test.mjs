import a from 'node:assert/strict';
import {advance,fresh,predict,maxActions} from './model.mjs';
const drive=(s,k,n=1)=>Array(n).fill(k).reduce(advance,s);
const home=[-2,0,2,-2,2,0].reduce((s,head)=>{
 while(s.head!==head)s=advance(s,s.head<head?'up':'down');
 const p=predict(s);a.equal(p.ring,false);s=advance(s,'step');a.equal(s.swing,p.swing);
 return s;
},fresh());
a.equal(home.phase,'won');a.equal(home.rings,0);a.equal(home.at,6);
a.equal(drive(fresh(),'step',6).last,'woke');
const first=advance(fresh(),'step');a.equal(first.swing,3);a.equal(advance(first,'wait').swing,1);
a.equal(drive(fresh(),'wait',maxActions).last,'tired');
console.log('Six quiet ledges, neutral-head wake, damped pause, and approach budget verified.');
