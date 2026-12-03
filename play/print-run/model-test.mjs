import a from 'node:assert/strict';
import {initial,cells,action,target} from './model.mjs';
const run=(s,ops)=>ops.reduce(action,s);
const first=['rotate','stamp'],second=['swap','rotate','rotate','rotate','down','stamp'];
const win=run(initial(),[...first,'dry',...second]);a.equal(win.last,'matched');a.deepEqual(win.paper,target);
const reverse=run(initial(),[...second,'dry','swap',...first]);a.equal(reverse.last,'matched');a.deepEqual(reverse.paper,target);
a.equal(run(initial(),[...first,...second]).last,'smear');a.equal(action(initial(),'stamp').last,'misprint');
a.equal(action(initial(),'left').last,'edge');a.equal(run(initial(),[...first,'stamp']).last,'used');
for(let ink=0;ink<2;ink++){
 let wins=[];
 for(let r=0;r<4;r++)for(let x=0;x<4;x++)for(let y=0;y<4;y++){
  const c=cells(ink,r,x,y);if(c&&c.every(i=>target[i]&(1<<ink)))wins.push([r,x,y]);
 }
 a.deepEqual(wins,ink?[[3,0,1]]:[[1,0,0]]);
}
console.log('Unique registration per ink, correct dry overlap, wet smear and misprint verified.');
