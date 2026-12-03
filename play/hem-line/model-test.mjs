import a from 'node:assert/strict';
import {edge,inBend,initial,step,finish,limit} from './model.mjs';
export function policy(s,mode='smart'){
 const slow=mode==='slow'||(mode==='smart'&&inBend(s.y,1));
 const x=s.x+s.v*.24, target=edge(s.y+(slow?.43:1));
 return {slow,turn:Math.abs(target-x)>.145?Math.sign(target-x):0};
}
function play(mode){let s=initial();while(s.phase!=='won'&&s.phase!=='lost')s=step(s,mode==='none'?{}:policy(s,mode));return s;}
const win=play('smart');a.equal(win.phase,'won',JSON.stringify([win.y,win.tick,win.miss]));a.equal(win.y,finish);
const flat=play('fast');a.equal(flat.phase,'lost');a.ok(flat.miss>=7);
const tooSlow=play('slow');a.equal(tooSlow.phase,'lost');a.ok(tooSlow.y<finish);
a.equal(play('none').phase,'lost');
a.equal(tooSlow.tick,limit);
console.log('Brake on bends only wins in',win.tick,'ticks with',win.miss,'misses; always fast or slow loses.');
