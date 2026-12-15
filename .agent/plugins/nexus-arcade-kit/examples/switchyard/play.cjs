// Run from a review workspace. node play.cjs NAME UNMODIFIED_SHARED_PLAYER.mjs
// NAME.json is the exact bundle assembled into NAME/game/ with submission.mjs.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const dir=path.resolve(process.argv[2]),root=dir+'/game/build/',bundle=sha(fs.readFileSync(dir+'.json'));
const desc=require(dir+'/game/install/game.json'),files=fs.readdirSync(root,{recursive:true}).filter(k=>fs.statSync(root+k).isFile()).sort().map(k=>{const b=fs.readFileSync(root+k);return {path:k,bytes:b.length,sha256:sha(b)}});
const m={...desc,files,source:{repository:'LuminaryLabs-Dev/NexusArcade-Games',basePath:'games/switchyard/build',ref:'0'.repeat(40)}};
const mod=fs.readFileSync(process.argv[3]);
const server=http.createServer((q,r)=>{let k=q.url.slice(1);if(!k)return r.end('<!doctype html><body style="display:flex;margin:0;height:100vh">');if(!files.some(f=>f.path===k)&&k!=='loader.mjs'){r.writeHead(404);return r.end()}r.setHeader('Content-Type',k.endsWith('js')?'text/javascript':k.endsWith('.css')?'text/css':'application/json');r.end(k==='loader.mjs'?mod:fs.readFileSync(root+k))});
const started=Date.now(), trace={bundle,version:m.version,kind:'automated',player:sha(mod),reviewer:'coordinator',runs:[],errors:[]};
const plans={CAACAC:[1,16.4,24.6,29.4,34],CACCAA:[1,16.4,20.6,29.4],CAACCA:[1,16.4,24.6,34],CACACA:[1,16.4,20.6,24.6,29.4,34]};
async function play(browser,group,scenarios){
 const touch=group==='touch',ctx=await browser.newContext({hasTouch:touch,viewport:touch?{width:844,height:390}:{width:1280,height:720}});
 const p=await ctx.newPage(),wait=t=>p.waitForTimeout(t);
 p.on('pageerror',e=>trace.errors.push(String(e)));p.setDefaultTimeout(6000);
 await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.evaluate(async m=>{const {preparePackage,webSession}=await import('/loader.mjs'),s=new AbortController().signal;window.player=webSession(m,await preparePackage(m,m,k=>location.origin+'/'+k,s),s);document.body.append(player.container);await player.start()},m);
 const f=p.frames().at(-1);await f.evaluate(()=>window.focus());await wait(400);
 const snap=()=>f.evaluate(()=>{const s=switchyard.sim;return {state:s.state,t:+s.waveTimer.toFixed(3),score:s.score,lives:s.lives,b:s.switchB.state,signal:s.signalS.isGreen,delivered:s.waveDeliveredCount,express:s.express?.delivered,opening:s.opening?.name||'Original',pattern:s.spawnSchedule.map(x=>x.destination.id[0]).join(''),label:document.querySelector('#express-contract').textContent}});
 const click=id=>f.locator('#btn-'+id)[touch?'tap':'click']();
 let previous;
 for(const [i,strategy] of scenarios.entries()){
  const id=group+'-'+i,retry=previous?.state==='GAME_OVER';
  if(previous&&!retry){await click('next-wave');await wait(300);await click('pause');await click('quit-title')}
  const start=Date.now();await click(retry?'retry-run':'play-standard');
  let a=await snap(),run={id,group,strategy,start:a,wallStart:start-started,restartMs:retry?Date.now()-start:null,actions:[],events:[]};
  if(touch){await click('pause');await click('restart-current');run.practice=await snap()}
  let moves=(strategy==='idle'?[]:plans[strategy==='blind'?'CACACA':a.pattern]).map(t=>[t,'b']);
  if(['express','signal','spam'].includes(strategy))moves.push([15,'w']);
  if(strategy==='spam')moves.push([15.1,'w'],[15.2,'w'],[15.4,'w']);
  if(strategy==='signal'){moves.push([10,'2'],[13.5,'2']);for(const m of moves)if(m[0]===20.6)m[0]=21.5}
  moves.sort((a,b)=>a[0]-b[0]);
  let last='',shot=false;
  while(Date.now()-start<110000){
   a=await snap();const key=[a.score,a.lives,a.state,a.b,a.signal,a.delivered].join();
   if(last!==key){last=key;run.events.push(a)}
   if(a.state!=='PLAYING')break;
   if(a.t>=moves[0]?.[0]){
    let [,key]=moves.shift();if(touch)await click(key==='b'?'sw-b':'turbo-whistle');else await p.keyboard.press(key);
    run.actions.push({t:a.t,key,after:await snap()});
   }
   if(!shot&&a.t>18){await p.screenshot({path:dir+'-'+id+'.png'});shot=true}
   await wait(65)
  }
  run.end=a;run.wallMs=Date.now()-start;previous=a;
  await p.screenshot({path:dir+'-'+id+'-end.png'});
  console.log(id,strategy,a.pattern,a.state,a.score,a.delivered,a.lives,run.restartMs);
  trace.runs.push(run);
 }
 await ctx.close();
}
(async()=>{
 server.listen(0,'127.0.0.1');const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{trace.browser=browser.version();await Promise.all([play(browser,'cold',['idle','express']),play(browser,'keys',['route','signal','express']),play(browser,'touch',['express']),play(browser,'exploit',['spam']),play(browser,'habit',['blind'])])}
 finally{trace.elapsedMs=Date.now()-started;trace.runs.sort((a,b)=>a.id.localeCompare(b.id));fs.writeFileSync(dir+'-trace.json',JSON.stringify(trace,null,2)+'\n');await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
