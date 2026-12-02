import a from 'node:assert/strict';
import {fresh,step,cap} from './model.mjs';
const start=fresh(),run=r=>r.reduce(step,start);
const b=run(['wait','pier','pier','wait','deck']),f=run(['ferry','ferry','wait','wait','ferry']);
a.equal(b.last,'bridge');a.equal(b.piers,2);a.equal(b.timber,0);
a.equal(f.last,'ferry');a.equal(f.piers,0);a.equal(f.timber,2);
for(const s of [b,f]){a.equal(s.phase,'won');a.equal(s.delivered,2);a.equal(s.tick,8);a.equal(step(s,'wait'),s);}
a.equal(run(['pier']).last,'washout');a.equal(run(['ferry','ferry','ferry']).last,'adrift');
a.equal(run(['deck']).tick,0);a.equal(run(Array(cap).fill('wait')).last,'deadline');
console.log('Two routes on one tide with different stage/resource effects; wrong timing loses in different ways.');
