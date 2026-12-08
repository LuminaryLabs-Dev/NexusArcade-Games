import {readFileSync as read} from "node:fs";
import {createSceneRuntime} from "./engine/kits/simulation/configured-scene-runtime-kit/runtime.js";
let scene=JSON.parse(read('build/scene.json')),ids=JSON.parse(read('review/scene-ids.json'));
let g=Object.fromEntries(Object.values(ids).map(({id,t,s})=>[id,{position:t,collisionPosition:t,halfExtents:s.map(v=>Math.max(.1,v/2)),radius:Math.max(s[0],s[2])/2}]));
let ds=Object.keys(scene.bindings).filter(id=>scene.bindings[id].collider);
let sample=(v)=>{for(let d of ds){let a=g[d];if(Math.abs(v[0]-a.position[0])<=a.halfExtents[0]&&Math.abs(v[2]-a.position[2])<=a.halfExtents[2])return {groundHeight:0,normal:{x:0,y:1,z:0},surface:{fallZone:false,traction:.8,colliderId:d}};}return {groundHeight:-1000,normal:{x:0,y:1,z:0},surface:{fallZone:true}};};
export const runtime=()=>createSceneRuntime(scene,g,sample);
export function run(s,n,move=-1,jump=false){for(let i=0;i<n;i++)s.step(1/60,{y:move,jump:jump&&i===0});}
if(process.argv[1].endsWith('probe.mjs')){
 const s=runtime();run(s,22);console.log('takeoff',s.state.position,s.state.grounded);
 run(s,1,-1,true);for(let i=0;i<17;i++){run(s,5);console.log(i,s.state.position.map(x=>+x.toFixed(3)),s.state.score,s.state.jumps,s.state.checkpoint,s.state.respawns);}
}
