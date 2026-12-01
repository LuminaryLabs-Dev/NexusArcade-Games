import assert from 'node:assert/strict';
import {boards,won,createRun,select,assign,undo,borderStatus} from './rules.mjs';
for(const [index,b] of boards.entries()){
 assert(b.borders.every(({a,b})=>a<b&&([1,3].includes(b-a))));
 assert.equal(new Set(b.borders.map(({a,b})=>a+':'+b)).size,b.borders.length);
 const r=createRun(index);assert(!won(b,r.colors));assert(won(b,b.witness));
 for(let i=0;i<b.count;i++){select(r,i);assert(assign(r,b.witness[i]));}
 assert(won(b,r.colors));assert(!assign(r,1));
 assert(undo(r));assert(!won(b,r.colors));assert(assign(r,b.witness.at(-1)));
 assert(won(b,r.colors));
 const c=Array(b.count).fill(0);let n=0;
 for(let j=0;j<3**b.count;j++){
  let z=j; for(let i=0;i<c.length;i++){c[i]=z%3;z=Math.floor(z/3);}
  if(won(b,c))n++;
 }
 assert(n>=6&&n<3**b.count/2);
 console.log(b.title,n+' valid assignments');
}
assert.equal(borderStatus([0,1],{a:0,b:1,same:true}),'conflict');
assert.equal(borderStatus([0,null],{a:0,b:1,same:true}),'open');
// Canal Ward has no 3–4 rule; despite their different colors the witness wins.
assert.notEqual(boards[0].witness[3],boards[0].witness[4]);
assert(!boards[0].borders.some(({a,b})=>a===3&&b===4));
