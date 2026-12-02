import a from 'node:assert/strict';
import {fresh,trace,inspect,advance,crews} from './model.mjs';
const wins=[];
for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
 const q=[i,j,k];if(inspect(q).eligible)wins.push(q);
 q.forEach((ang,index)=>a.deepEqual(trace(index,ang).legs.map(x=>x[1]),crews[index].report.map(x=>x[1])));
}
a.deepEqual(wins,[[0,1,0]]);
const r=advance(advance(fresh(),1),'calibrate');
a.deepEqual(r.reading,{crew:1,bearing:'S'});a.strictEqual(advance(r,'calibrate'),r);
a.equal(advance(advance(r,'right'),'file').phase,'won');
a.equal(advance(advance(advance(fresh(),1),'right'),'file').phase,'won');
const wrong=advance(fresh(),'file');a.equal(wrong.phase,'ready');a.equal(advance(wrong,'file').phase,'lost');
console.log('64 compass states: only Birch +90° qualifies; all leg lengths, optional calibration and failure limits proved.');
