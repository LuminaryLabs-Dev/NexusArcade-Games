// Usage: node tests/switchyard-lifecycle.mjs [path/to/assembled/game]
// Requires a local Chrome or Chromium and a disposable, isolated browser profile.
// Uses the actual UI and Engine fixed ticks. This is not a wall-clock performance test.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,realpath,rm} from 'node:fs/promises';
import {spawn,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';

async function exercise(){
  const check=(ok,label)=>{if(!ok)throw Error(label)};
  const frame=document.querySelector('iframe');
  async function open(){
    const loaded=new Promise(resolve=>frame.onload=resolve);
    const {surface,preparePackage}=await import('/package-player.mjs');
    const manifest=await (await fetch('/manifest.json')).json();
    const pkg=await preparePackage(manifest,manifest,key=>location.origin+'/build/'+key,new AbortController().signal);
    frame.srcdoc=surface;
    await loaded;
    await pkg.mount(frame);
    const w=frame.contentWindow;
    for(let i=0;i<150&&!w.switchyard;i++)await new Promise(resolve=>setTimeout(resolve,100));
    check(w.switchyard?.sim.state==='TITLE','Title did not mount');
    const gl=w.switchyard.renderer.view.gl;
    check(gl.getParameter(gl.DEPTH_BITS)>0&&gl.isEnabled(gl.DEPTH_TEST),'Missing depth test');
    return w.switchyard;
  }
  function click(name){
    const button=frame.contentDocument.getElementById('btn-'+name);
    check(button&&!button.disabled,'Missing or disabled control '+name);
    button.click();
  }
  const {sim:s,runtime}=await open();
  click('play-standard');
  for(let i=0;i<16000&&s.state==='PLAYING';i++)runtime.step();
  check(s.state==='GAME_OVER'&&s.lives===0,'Unattended shift did not fail');
  click('retry-run');
  check(s.state==='PLAYING'&&s.score===0&&s.lives===3&&s.currentWave===1,'Retry retained prior state');
  const waves=[];
  for(let wave=1;wave<=10;wave++){
    let t;
    for(let tick=0;tick<30000&&s.state==='PLAYING';tick++){
      if(!t||t.isRemoved)t=s.trains.find(v=>!v.isRemoved&&!v.isCrashed);
      for(const [side,signal] of [['N',s.signalN],['S',s.signalS]]){
        const go=!!t&&t.entrance===side&&t.stage==='APPROACH';
        if(signal.isGreen!==go)click('sig-'+side.toLowerCase());
      }
      if(t){
        const upper=['AMBER','CYAN'].includes(t.destination.id);
        const end=Number(['CYAN','LIME'].includes(t.destination.id));
        for(const [id,route] of [['A',Number(!upper)],[upper?'B':'C',end]]){
          const sw=s['switch'+id];
          if(!sw.locked&&sw.state!==route)click('sw-'+id.toLowerCase());
        }
      }
      runtime.step();
    }
    check(s.state===(wave===10?'VICTORY':'WAVE_CLEAR')&&s.currentWave===wave&&s.lives===3,'Wave failed '+wave);
    waves.push(s.waveDeliveredCount);
    if(wave!==10)click('next-wave');
  }
  check(waves.reduce((total,n)=>total+n,0)>=100,'Unexpectedly short campaign');
  const score=s.score;
  click('vic-endless');
  check(s.isEndless&&s.state==='PLAYING','Victory did not unlock endless');
  const again=await open();
  const save=again.storage.memoryData;
  check(save.endlessUnlocked&&save.bestWave===10&&save.bestScore===score,'Unlock or record lost after reload');
  click('play-endless');
  check(again.sim.isEndless&&again.sim.state==='PLAYING','Saved unlock did not launch');
  return {waves,score,renderer:again.renderer.constructor.name};
}

const game=await realpath(process.argv[2]||'games/switchyard');
const root=await realpath(path.join(game,'build'));
const player=await readFile(new URL('../.agent/plugins/nexus-arcade-kit/scripts/package-player.mjs',import.meta.url));
const manifest=await readFile(path.join(game,'install/manifest.json')).catch(e=>{
  if(e.code!=='ENOENT')throw e;
  return readFile(new URL('../registry/games/NXA-000017.json',import.meta.url));
});
const chrome=[process.env.CHROME_PATH,'google-chrome','chromium','chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(x=>x&&spawnSync(x,['--version'],{stdio:'ignore'}).status===0);
assert(chrome,'Set CHROME_PATH to Chrome or Chromium');
const content={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.nexus':'application/json','.json':'application/json'};
const driver='<!doctype html><body><iframe width="1280" height="720"></iframe><script>('+exercise.toString()+')().then(r=>document.body.textContent="SUCCESS "+JSON.stringify(r),e=>document.body.textContent="FAIL "+e.stack)</script>';
const server=createServer(async(req,res)=>{
  try{
    if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(driver);return}
    if(req.url==='/package-player.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(player);return}
    if(req.url==='/manifest.json'){res.writeHead(200,{'Content-Type':'application/json'});res.end(manifest);return}
    if(!req.url.startsWith('/build/'))throw Error('Not a game file');
    const file=await realpath(path.join(root,req.url.slice(7)));
    if(!file.startsWith(root+path.sep))throw Error('Outside build');
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':content[path.extname(file)]||'application/octet-stream'});
    res.end(data);
  }catch{res.writeHead(404);res.end()}
});
const profile=await mkdtemp(path.join(tmpdir(),'yard-test-'));
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const proc=spawn(chrome,['--headless=new','--enable-unsafe-swiftshader','--no-first-run','--user-data-dir='+profile,'--dump-dom','--virtual-time-budget=30000','http://127.0.0.1:'+server.address().port+'/'],{timeout:90000,stdio:['ignore','pipe','inherit']});
  let html='';
  proc.stdout.on('data',chunk=>html+=chunk);
  const code=await new Promise((resolve,reject)=>{proc.once('error',reject);proc.once('close',resolve)});
  assert.equal(code,0);
  const result=html.match(/<body>SUCCESS (\{.*\})<\/body>/);
  assert(result,html.slice(0,500));
  console.log(JSON.parse(result[1]));
}finally{
  server.close();
  await rm(profile,{force:true,recursive:true,maxRetries:4});
}
