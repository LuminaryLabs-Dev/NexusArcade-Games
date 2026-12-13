import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html = part => readFileSync(new URL('../games/cargo-crush/'+part+'/index.html', import.meta.url),'utf8');
const build = html('build');
const start = build.indexOf('const core=(()=>');
const end = build.indexOf('const app=(()=>');
assert(start >= 0 && end > start);
const {core,renderModule,menuModule} = runInNewContext(
  build.slice(start,end)+';({core,renderModule,menuModule})', {}, {timeout:2000}
);

test('Cargo Crush ships the same script in source and build',()=>{
  assert.equal(build,html('source'));
});

test('arena dimensions and contract survive the packaged module boundaries',()=>{
  const {W,H,CONTRACT}=core;
  const {VIEW_W,VIEW_H,ARENA}=renderModule;
  assert.deepEqual([W,H,CONTRACT],[1040,680,420]);
  assert.deepEqual([VIEW_W,VIEW_H],[1440,900]);
  assert.deepEqual([ARENA.w,ARENA.h],[W,H]);
  assert(ARENA.x>=0 && ARENA.y>=0 && ARENA.x+W<=VIEW_W && ARENA.y+H<=VIEW_H);
  const s=core.makeState(),menu=menuModule.createMenu();
  const [x,y]=menuModule.menuButtonCenter(s,menu,'play');
  assert.equal(menuModule.spatialButtonAt(s,menu,x,y),'play');
});

test('saved package supports a complete shift and another run',()=>{
  let s=core.command(core.makeState(),'play');
  core.advance(s,1,{x:1,fire:true,auto:true});
  core.advance(s,1.65,{fire:true,auto:true});
  assert(s.player.cargo>0);
  core.advance(s,1.1,{x:-1});
  core.advance(s,1.3);
  assert(s.banked>0);
  const active=s.active;
  s=core.command(s,'pause');
  core.advance(s,1);
  assert.equal(s.active,active);
  s=core.command(s,'resume');
  core.advance(s,300);
  assert.equal(s.mode,'results');
  assert.equal(s.active,300);
  const best=s.best;
  s=core.command(s,'restart');
  assert.equal(s.mode,'play');
  assert.equal(s.banked,0);
  assert.equal(s.best,best);
});
