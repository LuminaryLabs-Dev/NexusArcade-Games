// Run from a review workspace. node play.cjs NAME UNMODIFIED_SHARED_PLAYER.mjs
// NAME.json is the exact bundle assembled into NAME/game/ with submission.mjs.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const dir=path.resolve(process.argv[2]),root=dir+'/game/build/',bundle=sha(fs.readFileSync(dir+'.json'));
const desc=require(dir+'/game/install/game.json'),files=fs.readdirSync(root,{recursive:true}).filter(k=>fs.statSync(root+k).isFile()).sort().map(k=>{const b=fs.readFileSync(root+k);return {path:k,bytes:b.length,sha256:sha(b)}});
const m={...desc,files,source:{repository:'LuminaryLabs-Dev/NexusArcade-Games',basePath:'games/switchyard/build',ref:'0'.repeat(40)}};
const mod=fs.readFileSync(process.argv[3]);
const server=http.createServer((q,r)=>{let k=q.url.slice(1);if(!k)return r.end('<!doctype html><body style="display:flex;margin:0;height:100vh">');if(k==='yard-vr.mjs'){r.setHeader('Content-Type','text/javascript');return r.end(fs.readFileSync('yard-vr.mjs'))}if(!files.some(f=>f.path===k)&&k!=='loader.mjs'){r.writeHead(404);return r.end()}r.setHeader('Content-Type',k.endsWith('js')?'text/javascript':k.endsWith('.css')?'text/css':'application/json');r.end(k==='loader.mjs'?mod:fs.readFileSync(root+k))});
const started=Date.now(), trace={bundle,version:m.version,kind:'automated',player:sha(mod),reviewer:'coordinator',runs:[],errors:[]};
const plans={CAACAC:[1,16.4,24.6,29.4,34],CACCAA:[1,16.4,20.6,29.4],CAACCA:[1,16.4,24.6,34],CACACA:[1,16.4,20.6,24.6,29.4,34]};

async function sandbox(browser,opts={}){
 const {cabinet,...rest}=opts;const ctx=await browser.newContext({hasTouch:true,viewport:{width:1280,height:720},...rest});
 const p=await ctx.newPage(),wait=t=>p.waitForTimeout(t);
 p.on('pageerror',e=>{console.error(e);trace.errors.push(String(e))});p.setDefaultTimeout(5000);
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,140))});
 await p.goto('http://127.0.0.1:'+server.address().port+'/');
 await p.evaluate(async ({m,cabinet})=>{const {preparePackage,webSession,surface}=await import('/loader.mjs'),s=new AbortController().signal;
 const pkg=await preparePackage(m,m,k=>location.origin+'/'+k,s);
 if(cabinet){
  const frame=document.createElement('iframe');frame.style='flex:1;border:none';document.body.append(frame);
  await new Promise((ok,fail)=>{frame.onload=()=>pkg.mount(frame,true).then(ok,fail);frame.srcdoc=surface});
  const controls=await import('/yard-vr.mjs'),w=frame.contentWindow;
  window.cabPress=input=>{if(!controls.yardMenu(w,input.a,input.b))controls.playYard(w,input,{})}
 }else{window.player=webSession(m,pkg,s);document.body.append(player.container);await player.start()}},{m,cabinet});
 const f=p.frames().at(-1);await f.evaluate(()=>window.focus());await wait(500);
 const click=async id=>{
 const pos=await f.evaluate(id=>{const a=switchyard.renderer.anchors[id];if(!a)throw Error(id);return [a.u*innerWidth,a.v*innerHeight]},id);
 await p.touchscreen.tap(...pos);await wait(160)};
 return {p,f,ctx,click,wait};
}
const assert=require('node:assert/strict');
const report={playState:'PLAYING',pauseState:'PAUSED',titleState:'TITLE',bundle,player:sha(mod),reviewer:'coordinator',hostControls:sha(fs.readFileSync('yard-vr.mjs')),errors:trace.errors,captures:[],layouts:[],lifecycle:[],camera:[],cabinet:[],hardware:null,hostOverlay:'The rooftop host adds status and control bars and modal text in paintYard.'};
async function audit(browser,cabinet){
 const {p,ctx,f,click,wait}=await sandbox(browser,cabinet?{cabinet,viewport:{width:960,height:540}}:{});
 const snap=async(label,shot=false)=>{
 const scene=await f.evaluate(label=>{
  const sim=switchyard.sim,view=switchyard.renderer,gl=view.view.gl;
  const rect=e=>e.getBoundingClientRect();
  const visible=[...document.querySelectorAll('body *:not(canvas):not(#app-container):not(script)')].filter(el=>{
   if(!el.textContent.trim()||!rect(el).width||!rect(el).height)return false;
   for(let n=el;n&&n!==document.body;n=n.parentElement){
    const st=getComputedStyle(n);
    if(st.clipPath==='inset(100%)'||st.visibility==='hidden'||Number(st.opacity)===0)return false;
   }
   return true
  }).map(e=>e.id||e.tagName);
  const anchors=structuredClone(view.anchors),targets=view.targets.map(t=>t.id);
  return {label,cabinet:view.cabinet,viewport:[innerWidth,innerHeight],visible,anchors,targets,mode:sim.state,score:sim.score,view:view.facing,
   depthBits:gl.getParameter(gl.DEPTH_BITS),depthTest:gl.isEnabled(gl.DEPTH_TEST),triangles:view.view.sizes.reduce((a,b)=>a+b,0)/3,
   graphicsError:gl.getError(),bridge:sim.bridgeArmed,south:sim.signalS.isGreen,b:sim.switchB.state,settings:view.settings,
   muted:sim.audio.muted,reduced:sim.reducedMotion,volume:sim.audio.volume};
 },label);
 if(shot){const image=await p.screenshot({path:dir+'-'+label+'.png'});report.captures.push({file:path.basename(dir)+'-'+label+'.png',label,sha256:sha(image)})}
 console.log(label,scene.mode,scene.visible.length,scene.cabinet,scene.bridge,scene.b);
 report.layouts.push(scene);return scene;
 };
 const press=async code=>{await p.keyboard.press(code);await wait(190)};
 if(cabinet){
  const send=async a=>{await p.evaluate(a=>cabPress(a),a);await wait(110)};
  const title=await snap('cabinet-title',true);assert(title.cabinet);
  await send({a:true});await wait(220);report.cabinet.push((await snap('cabinet-start')).mode);
  await send({x:0,y:-1});await send({b:true});await send({b:true});
  const play=await snap('cabinet-lever',true);assert(play.bridge&&play.south&&play.b===1);
  await send({yButton:true});await send({yButton:true});await wait(230);report.cabinet.push((await snap('cabinet-pause')).mode);
  await send({a:true});await wait(230);report.cabinet.push((await snap('cabinet-resume')).mode);
 }else{
  await snap('station',true);
  await click('open-settings');const opt=await snap('settings',true);assert(opt.settings);
  for(const id of ['toggle-reduced-motion','volume','toggle-mute-switch'])await click(id);
  const saved=await snap('options');assert(saved.muted&&saved.reduced!==opt.reduced&&saved.volume!==opt.volume);
  await click('close-settings');await click('start-tutorial');const tut=await snap('lesson',true);assert.equal(tut.mode,'TUTORIAL');
  await click('skip');await click('play-standard');await wait(180);
  report.camera.push((await snap('straight',true)).label);
  await click('view');report.camera.push((await snap('angled',true)).label);
  await click('switchB');await click('bridge');const turn=await snap('divert',true);
  assert(turn.b===1&&turn.bridge);report.lifecycle.push(turn.mode);
  await click('pause');report.lifecycle.push((await snap('pause',true)).mode);
  await click('restart-current');const fresh=await snap('restart');report.lifecycle.push(fresh.mode);
  assert(!fresh.bridge&&!fresh.b);
  await p.setViewportSize({width:844,height:390});await wait(300);
  await click('desk-bridge');await click('desk-sw-b');const small=await snap('touch',true);
  assert(small.bridge&&small.b===1);
  await click('pause');await click('quit-title');report.lifecycle.push((await snap('return')).mode);
  await click('play-standard');report.lifecycle.push((await snap('reenter')).mode);
  await press('Space');await click('resume');assert.equal((await snap('resume')).mode,'PLAYING');
  const stored=await f.evaluate(()=>JSON.parse(localStorage.getItem('switchyard_arcade_v1')).settings);
  report.saved=stored;assert(stored.muted&&stored.reducedMotion===saved.reduced);
 }
 await ctx.close();
}
(async()=>{
 server.listen(0,'127.0.0.1');const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{await audit(browser,false);await audit(browser,true);report.browser=browser.version()}
 finally{fs.writeFileSync(dir+'-space.json',JSON.stringify(report,null,2));await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
