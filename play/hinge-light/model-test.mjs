import a from 'node:assert/strict';
import {evaluate,targets,bins,polygon} from './model.mjs';
const solutions=[];for(let i=0;i<512;i++){
 const v=[i>>6,(i>>3)&7,i&7];if(evaluate(v).every(p=>p.fit))solutions.push(v);
}
a.deepEqual(solutions,[[1,6,5]]);
a.deepEqual(evaluate([7,6,5]).map(w=>w.fit),[true,false]);
a.deepEqual(evaluate([3,7,7]).map(w=>w.fit),[false,true]);
a(targets.every(w=>w.length===bins));
a.notDeepEqual(polygon(0,0),polygon(0,1));
console.log('512 joint settings checked; single-wall fits do not qualify.');
