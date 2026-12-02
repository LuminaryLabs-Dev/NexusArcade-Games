import a from 'node:assert/strict';
import {fresh,step} from './model.mjs';
const s=fresh(),b=step(s,'brush');a.equal(b.x,s.x);a.equal(b.y,s.y);a.equal(b.actions,1);a(b.revealed.includes('1,2'));a.equal(b.brushes,2);
const fail=['E','E','E'].reduce(step,s);a.equal(fail.last,'bunch');a.equal(fail.tension,6);
const win=['brush','E','brush','N','N','E','E','E','E','S','S'].reduce(step,s);a.equal(win.last,'opening');a.equal(win.tension,0);a.equal(win.actions,11);
const wall=step(s,'W');a.equal(wall.last,'wall');a.equal(wall.actions,0);
a.equal(step(win,'W'),win);console.log('Grain changes the outcome: direct pressure bunches; a brushed detour clears.');
