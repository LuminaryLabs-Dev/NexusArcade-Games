import assert from 'node:assert/strict';
import{fresh,travel,illuminate,won,paths,open}from'./model.mjs';
const move=(s,to)=>{const next=travel(s,to).state;assert(next,'No route '+s.at+' to '+to);return next;};
let s=fresh();
s=move(s,'hub');s=move(s,'point');const early=illuminate(s);
assert(early);assert.equal(travel(move(move(early,'hub'),'shore'),'inlet').why,'gate');
assert(open(s,paths[0])); // the exact pre-light snapshot is safe to restore
s=fresh();s=illuminate(move(s,'inlet'));s=move(move(s,'shore'),'hub');s=illuminate(move(s,'point'));
s=move(move(move(s,'hub'),'bar'),'base');s=illuminate(move(s,'east'));
assert.equal(travel(s,'base').why,'gate');
s=move(move(s,'ridge'),'light');assert(won(s));assert.equal(travel(s,'ridge').why,'complete');
assert.deepEqual(fresh(),{at:'shore',lit:0});
console.log('Premature gate loss, pre-light recovery, full path, doors and exact reset verified.');
function reachesExit(start){
 const queue=[start], seen=new Set();
 for(let i=0;i<queue.length;i++){
  const s=queue[i], key=s.at+':'+s.lit;
  if(seen.has(key))continue;seen.add(key);
  if(won(s))return true;
  for(const [a,b] of paths)if(a===s.at||b===s.at){const r=travel(s,a===s.at?b:a);if(r.state)queue.push(r.state);}
  const lit=illuminate(s);if(lit)queue.push(lit);
 }
 return false;
}
assert.equal(reachesExit(early),false);
assert.equal(reachesExit(fresh()),true);
