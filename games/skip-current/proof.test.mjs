import test from "node:test";
import assert from "node:assert/strict";
import {runtime,run} from "./probe.mjs";
test("walking off cannot pick up the suspended relay and returns to start",()=>{
 const s=runtime();run(s,50);run(s,90,0);assert(s.state.respawns>0);assert.equal(s.state.score,0);assert.equal(s.state.jumps,0);
});
test("timed jumps score both relays; reset clears checkpoint, scoring and jump state",()=>{
 const s=runtime();run(s,22);run(s,1,-1,true);run(s,63);console.log("second",s.state.position,s.state.score,s.state.checkpoint);
 assert.equal(s.state.score,1);assert(s.state.checkpoint);
 run(s,1,-1,true);run(s,88);assert.equal(s.state.score,2);assert.equal(s.state.status,"won");assert.equal(s.state.jumps,2);assert.equal(s.state.respawns,0);
 s.reset();assert.equal(s.state.status,"playing");assert.equal(s.state.score,0);assert.equal(s.state.checkpoint,null);
});
test("miss the second jump and recover at the middle checkpoint with the first relay retained",()=>{
 const s=runtime();run(s,22);run(s,1,-1,true);run(s,63);run(s,30);run(s,112,0);
 assert(s.state.respawns>0);assert.equal(s.state.score,1);assert(s.state.checkpoint);
});
