// Browser smoke check on a reviewed submission. No checkout or listening port.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {inventory,evaluate} from './submission.mjs';
const [file,output,mode,selector,press='ArrowRight']=process.argv.slice(2);
assert(file&&output&&['native','browser'].includes(mode),'Use preview.mjs BUNDLE NEW_DIR native|browser [START_SELECTOR] [KEY]');
const require=createRequire(import.meta.url);
function browserModule(){
 if(process.env.ARCADE_PLAYWRIGHT)return require.resolve(process.env.ARCADE_PLAYWRIGHT);
 try{return require.resolve('playwright')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
 return require.resolve(resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
}
const playwright=browserModule();
const {chromium}=require(playwright);
const routeBytes=process.argv[7]?await readFile(process.argv[7]):null;
const routes=routeBytes?JSON.parse(routeBytes):null;
if(routeBytes){
 assert(mode==='native'&&Array.isArray(routes)&&routes.length>0&&routes.length<=8,'Supply one to eight native routes');
 for(const r of routes){
  assert(typeof r.name==='string'&&r.name.trim()&&['won','lost','respawn','playing'].includes(r.expect),'Name the route and expected state');
  assert(Array.isArray(r.steps)&&r.steps.length>0&&r.steps.length<=50,'Expected a list of targets');
  let total=0;
  for(const step of r.steps){
   assert(Array.isArray(step)&&step.length===4,'Each target is [x, z, frames, jump]');
   const [x,z,frames,jump]=step;
   assert(Number.isFinite(x)&&Number.isFinite(z)&&Number.isInteger(frames)&&frames>0&&typeof jump==='boolean','Invalid target');
   total+=frames;
  }
  assert(total<=600,'Use up to 600 steps per route for this short replay');
 }
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const raw=await readFile(file),bundle=JSON.parse(raw),files=inventory(bundle),report=evaluate(bundle,files);
const bytes=new Map([...files].filter(([k])=>k.startsWith('build/')).map(([k,v])=>['/'+k.slice(6),v]));
const portable=report.runtime?.runtime==='arcade-interface-v1';
if(portable){
 assert(mode==='native'&&!routes,'Use native preview without platformer replay for an interface package');
 const runtime=await readFile(new URL('./package-player.mjs',import.meta.url));
 assert.equal(hash(runtime),'c2f09b8f8137431cfb64da63a2d5f9b76293b7d7d845c538dcfd5c87373a4211');
 bytes.set('/_package-player.mjs',runtime);
}
const origin='https://preview.invalid';
const engine='https://cdn.jsdelivr.net/gh/LuminaryLabs-Dev/NexusArcade@13fcb7cb066992de7e8f946b6db6d6a3c54daf88/console/native-player.mjs';
const three='https://cdn.jsdelivr.net/npm/three@0.186.1/build/';
if(mode==='native'){
 assert.deepEqual(report.gaps,[]);
 assert.equal(report.runtime.format,'nexus-project');
 bytes.set('/',Buffer.from('<!doctype html><style>body{margin:0}#v{height:100vh}canvas{display:block}.game-controls{position:absolute;bottom:0}</style><div id="v"></div><script type="importmap">'+JSON.stringify({imports:{three:three+'three.module.js'}})+'</script>'));
}else assert(bytes.has('/index.html'),'Missing browser entry');
await mkdir(output);
const summary={browserSource:process.env.ARCADE_PLAYWRIGHT?'configured':playwright.includes('codex-runtimes')?'codex-runtime':'local',candidateSha256:hash(raw),mode,gaps:report.gaps,errors:[],requests:{},acceptance:'NOT ASSESSED'};
const browser=await chromium.launch({channel:process.env.ARCADE_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1120,height:700},serviceWorkers:'block',acceptDownloads:false});
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>summary.errors.push(e.message));
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin===origin){
   const b=bytes.get(decodeURIComponent(u.pathname));
   if(!b)return r.abort();
   summary.requests[u.pathname]=hash(b);
   const mime={js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',nexus:'application/json',png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg',wav:'audio/wav',html:'text/html'};
   return r.fulfill({body:b,contentType:u.pathname==='/'?'text/html':mime[u.pathname.split('.').pop()]||'application/octet-stream'});
  }
  if(mode==='native'&&[engine,three+'three.module.js',three+'three.core.js'].includes(u.href)){
   const res=await r.fetch({maxRedirects:0});
   const b=await res.body();summary.requests[u.href]=hash(b);
   if(!res.ok()||(u.href===engine&&hash(b)!=='ea138cdd9e63ef5afeccfb804eb0fe11acd7de9528ef1a0384c0eb7bbf0121c6'))return r.abort();
   return r.fulfill({response:res,body:b});
  }
  return r.abort();
 });
 await p.goto(origin+(mode==='native'?'/':'/index.html'));
 if(portable){
  const desc=JSON.parse(bytes.get('/game.nexus'));
  const manifest={id:desc.id,version:desc.version,slug:JSON.parse(files.get('install/game.json')).slug,entry:'game.nexus',
    source:{repository:'LuminaryLabs-Dev/NexusArcade-Games',basePath:'games/'+JSON.parse(files.get('install/game.json')).slug+'/build',ref:'0'.repeat(40)},
    files:report.runtime.files.map(path=>({path,bytes:bytes.get('/'+path).length,sha256:hash(bytes.get('/'+path))}))};
  await p.evaluate(async m=>{
    const {preparePackage,webSession}=await import('/_package-player.mjs');
    const signal=new AbortController().signal;
    const pkg=await preparePackage(m,m,path=>location.origin+'/'+path,signal);
    window.player=webSession(m,pkg,signal);
    document.body.style.cssText="display:flex;margin:0;height:100vh";document.body.style.cssText="display:flex;margin:0;height:100vh";document.body.replaceChildren(player.container);
    await player.start();
  },manifest)
 }else if(mode==='native')await p.evaluate(async engine=>{
  const d=await (await fetch('/game.nexus')).json(),scene=await (await fetch('/'+d.startScene)).json();
  const {mountGame}=await import(engine);
  window.player=mountGame(document.querySelector('#v'),scene,s=>window.latest=s);
 },engine);
 await p.waitForTimeout(600);
 const shot=async name=>{
  await p.screenshot({path:resolve(output,name+'.png')});
  summary[name]=await p.evaluate(()=>({text:document.body.innerText.slice(0,1024),state:window.latest?.status,score:window.latest?.score,position:window.latest?.position}));
 };
 await shot('start');
 if(selector&&selector!=='-')await (portable?p.frameLocator('iframe[data-nexus-surface]'):p).locator(selector).click();
 await p.keyboard.down(press);await p.waitForTimeout(410);await p.keyboard.up(press);await p.waitForTimeout(240);
 await shot('input');
 if(routes){
  summary.routeFileSha256=hash(routeBytes);
  summary.routes=[];
  for(const route of routes){
   // Deterministic inputs through the pinned native game, separate from wall time and physical controls.
   const evidence=await p.evaluate(route=>{
    const game=window.player.game;
    game.reset();
    const point=v=>({elapsed:v.elapsed,position:v.position.slice(),score:v.score,status:v.status,respawns:v.respawns,collected:[...v.collected]});
    let v=game.step(.05,{}),highest=v.position[1];
    const reset=point(v),path=[];
    for(const [tx,tz,frames,jump] of route.steps){
     const start=v.elapsed;
     for(let i=0;i<frames;i++){
      let x=tx-v.position[0],y=tz-v.position[2];const len=Math.hypot(x,y);
      if(len<.24)x=y=0;else{x/=len;y/=len}
      v=game.step(.05,{x,y,jump:jump&&i===0});
      highest=Math.max(highest,v.position[1]);
      if(v.status!=='playing')break;
     }
     path.push({target:[tx,tz],start,jump,...point(v)});
     if(v.status!=='playing')break;
    }
    return {name:route.name,expected:route.expect,reset,path,highest,final:point(v)};
   },route);
   const end=evidence.final;
   evidence.matched=route.expect==='respawn'?end.respawns>0:route.expect===end.status;
   summary.routes.push(evidence);
  }
  summary.routeCheck=summary.routes.every(x=>x.matched)?'matched':'mismatch';
 }

 if(mode==='native')await p.evaluate(()=>player.dispose());
 if(summary.routeCheck==='mismatch')process.exitCode=2;
 assert.deepEqual(summary.errors,[]);
}finally{
 await browser.close();
 await writeFile(resolve(output,'smoke.json'),JSON.stringify(summary,null,2));
}
console.log(JSON.stringify(summary.input));
