import a from 'node:assert/strict';
import {fresh,pocket,pull,targets} from './model.mjs';
let s=fresh();const key=[...s.board].sort().join('|');
a.deepEqual(pocket(s.board,1).sort((a,b)=>a-b),[1,2,7]);
let b=pull(s,0,-1);a.equal(b.last,'blocked');a.equal(b.moves,0);a.equal(b.board,s.board);
for(const [choice,x,y] of [[1,1,0],[19,-1,0],[18,-1,0],[17,-1,0],[16,-1,0],[15,0,-1],[10,0,-1],[5,1,0]]){
 s=pull({...s,choice},x,y);a.equal([...s.board].sort().join('|'),key);a.notEqual(s.last,'blocked');
}
a.equal(s.moves,8);a.equal(s.last,'pattern');a(Object.entries(targets).every(([tile,i])=>s.board[i]===tile));
console.log('Connected pocket slides multiple tiles, rejects wall impact and reaches all targets in eight pulls.');
