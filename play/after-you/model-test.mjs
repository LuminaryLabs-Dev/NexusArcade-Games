import a from 'node:assert/strict';
import {fresh,step,layout,plates} from './model.mjs';
let s=fresh();a.equal(step(s,{handoff:true}),s);
for(let t=0;t<90;t++)s=step(s,{axis:1,brake:t>=10&&t<36});
a.equal(s.amber.x,layout.amberGate);a.equal(s.tape.length,90);
for(const [mode,last] of [['regular','deliveries'],['delayed','lift'],['no-favor','latch']]){
 let z=step(s,{handoff:true});a.equal(z.tape,s.tape);a.equal(z.amber.x,6);a.equal(z.tick,0);let both=false;
 while(z.phase==='replay'){
  const t=z.tick;both ||= plates(z).amber&&plates(z).blue;
  z=step(z,{axis:1,brake:(mode==='delayed'&&t<40)||(mode!=='no-favor'&&t>=25&&t<66)});
 }
 a.equal(z.last,last);if(mode==='regular'){a.equal(z.tick,82);a(both);a.equal(z.amber.x,95);a.equal(z.blue.x,95);}
 else if(mode==='delayed')a.equal(z.blue.x,39);else {a.equal(z.amber.x,71);a.equal(z.blue.x,95);}
 a.equal(step(z,{axis:-1}),z);
}
a.deepEqual(fresh().tape,[]);console.log('Shared pressure plates let both carts finish. Same tape fails if Blue is late or skips its plate.');
