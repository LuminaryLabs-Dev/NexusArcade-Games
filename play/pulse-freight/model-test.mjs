import a from 'node:assert/strict';
import {fresh,preview,advance} from './model.mjs';
const dial=(s,c)=>{while(s.charge!==c)s=advance(s,s.charge<c?'more':'less');return s;};
const pulse=(s,c)=>{const d=dial(s,c),p=preview(d),n=advance(d,'pulse');a.equal(p.offset,n.offset);return n;};
let s=fresh();a.equal(advance(s,'unload').pulses,0);
a.equal(pulse(s,4).last,'overrun');
for(const c of [1,1,1,1,1,1]){s=pulse(s,c);if(s.offset===3)s=advance(s,'unload');}
a.equal(s.last,'empty');
function run(lengths){
 let s=fresh();for(const c of lengths){s=pulse(s,c);if([3,8,13].includes(s.offset))s=advance(s,'unload');}
 a.equal(s.phase,'won');a(s.out.every(Boolean));a.equal(s.pulses,lengths.length);
}
run([3,4,1,4,1]);run([1,2,4,1,4,1]);
console.log('Five- and six-pulse wins, final-pulse unload, overrun and empty verified.');
