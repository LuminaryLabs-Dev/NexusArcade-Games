import a from 'node:assert/strict';
import {fresh,step,measure,cable,eyelets} from './model.mjs';
const initial=fresh();a.equal(step(initial),initial);a.equal(measure([[0,0],[3,4],[3,7]]),8);
export const route=[[0,-1,false],[7,0,false],[22,0,true],[26,1,true],[41,0,true],[43,0,false],[57,-1,true],[65,0,true],[67,0,false]];
function replay(overrides={}){
 let s=fresh(),frames=[];for(let t=0;t<100;t++){
  const [,dy,feed]=route.filter(([i])=>i<=t).at(-1);
  s=step(s,{start:t===0,dy:overrides.dy??dy,feed:overrides.feed??feed,cut:t===(overrides.cut??87)});
  frames.push(s);a.equal(s.length,measure(cable(s)));if(!['ready','running'].includes(s.phase))break;
 }return [s,frames];
}
const [end,frames]=replay();a.equal(end.last,'seam');a.deepEqual(end.anchors,[0,1]);a.equal(end.tick,88);
for(const [i,[x]] of eyelets.entries())a.equal(frames.find(f=>f.x===x).anchors[i],i);
a.equal(replay({feed:true})[0].last,'slack');a.equal(replay({feed:false})[0].last,'break');
a.equal(replay({cut:8})[0].last,'early');a.equal(replay({cut:-1})[0].last,'uncut');
a.equal(replay({dy:0,feed:true})[0].last,'miss');a.equal(step(end,{start:true}),end);
a.deepEqual(fresh().anchors,[]);console.log('Timed feed seats both eyelets and allows a taut cut; held feed slacks, no feed snaps, early and absent cuts fail.');
