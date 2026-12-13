import {embedded as cabinet,tools} from './cabinet.mjs';
import { createArboriaGame } from './core.mjs';
import { createArboriaView } from './globe.mjs';

import {createEngine,defineRuntimeKit} from '../vendor/nexusengine.mjs';
import {createSound} from './sound.mjs';
export function boot(world,STORE,{root=document,embedded=cabinet,records}={}){
const direct=root!==document, menu={index:-1};
const lifecycle=new AbortController(),{signal}=lifecycle;
const {enable,chime,dispose:closeSound}=createSound();
const listen=(type,fn)=>window.addEventListener(type,fn,{signal});
let frameId,padId,observer;
if(!direct){
listen('pointerdown',enable);
listen('keydown',enable);
}
const $=id=>root.getElementById(id), canvas=$('planet');

function readBest(){
  const raw=direct?records.read(STORE):localStorage.getItem(STORE);
  let value;
  try{value=JSON.parse(raw)}catch{}
  const positive=n=>Number.isFinite(n)&&n>0?n:0;
  return {score:positive(value?.score),vitality:positive(value?.vitality),
    masterySeconds:positive(value?.masterySeconds)||null};
}
let saved={};
try{saved=readBest()}catch{}
const game=createArboriaGame({seed:world.seed,best:saved,rainPrices:world.rainPrices});
const engine=createEngine({tick:{maxDelta:.1}});
engine.installKit(defineRuntimeKit({id:'arboria',systems:[
  {phase:'simulate',name:'restoration',system(_world,ctx){game.step(ctx.delta)}}
]}));
const view=createArboriaView(canvas,{signal,menu,embedded,direct,onFocus:id=>{if(id!==null)game.select(id)},onSelect:id=>{game.select(id);if(game.snapshot().mode==='play')game.action('primary');render()}});
let manual=false,last=performance.now(),toastTimer=0,lastEventCount=0,dragMoved=false,pointerDown=null;
const speciesButtons=[...root.querySelectorAll('[data-species]')];
let resultRecord;
function persist(best){
  if(resultRecord)return resultRecord;
  try{
    const previous=readBest();
    const merged={
      score:Math.max(previous.score,best.score),
      vitality:Math.max(previous.vitality,best.vitality),
      masterySeconds:Math.min(previous.masterySeconds??Infinity,best.masterySeconds??Infinity)
    };
    if(!Number.isFinite(merged.masterySeconds))merged.masterySeconds=null;
    if(JSON.stringify(previous)!==JSON.stringify(merged)){
      const data=JSON.stringify(merged);
      if(direct)records.set(STORE,data);
      else localStorage.setItem(STORE,data);
    }
    resultRecord=merged;
  }catch{
    resultRecord=best;
    toast('Records unavailable · score kept for this session');
  }
  return resultRecord;
}
function formatTime(s){const n=Math.max(0,Math.ceil(s));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1600)}
function render(){
  const s=game.snapshot();view.render(game,s);
  $('time').textContent=formatTime(s.remaining);$('score').textContent=s.score.toLocaleString();$('energy').textContent=Math.floor(s.energy);$('vitality').textContent=`${Math.floor(s.vitality)}%`;$('territory').textContent=s.unlockedCount;$('trees').textContent=s.trees.length;
  const m=s.currentMission;$('missionTier').textContent=m?`Tier ${s.missionIndex+1}`:'Mastery';$('missionText').textContent=m?m.label:'Arboria is fully restored.';$('missionFill').style.width=m?`${Math.min(100,m.current/m.target*100)}%`:'100%';
  const spec=s.species[s.selectedSpecies];$('selectedSpecies').textContent=spec.name;$('selectedCost').textContent=`${spec.cost} ☀`;
  speciesButtons.forEach((b,i)=>b.classList.toggle('active',i===s.selectedSpecies));
  const cell=s.cells[s.selectedCell],target=cell?(cell.unlocked?(cell.isWater?'Ocean cell':cell.treeId!==null?'Occupied grove':'Plantable soil'):(cell.neighbors.some(id=>s.cells[id].unlocked)?'Claim · 15 ☀':'Shrouded frontier')):'—';$('target').textContent=target;
  $('rain').classList.toggle('active',s.raining);$('rain').textContent=s.raining?`RAIN ${Math.ceil(s.rainRemaining)}s`:'RAIN · '+s.rainCost+' ☀';
  $('titleScreen').hidden=s.mode!=='title';$('pauseScreen').hidden=s.mode!=='pause';$('resultScreen').hidden=s.mode!=='result';$('hud').hidden=s.mode==='title';
  if(s.mode!=='result')resultRecord=null;
  if(s.mode==='result'){$('resultTitle').textContent=s.resultReason==='mastery'?'PLANET RESTORED':'TIME EXPIRED';$('resultScore').textContent=s.score.toLocaleString();$('bestScore').textContent=persist(s.best).score.toLocaleString();$('resultStats').textContent=`${Math.floor(s.vitality)}% vitality · ${s.unlockedCount} territory · ${s.trees.length} trees · ${s.missionIndex}/6 missions`;}
  if(JSON.stringify(s.events.at(-1))!==lastEventCount){const e=s.events.at(-1);lastEventCount=JSON.stringify(e);chime(e?.type);if(e&&e.type!=='start'&&e.type!=='species')toast(e.message)}
}
function seek(){
  const s=game.snapshot();
  if(s.mode!=='play')return;
  const here=s.cells[s.selectedCell];
  const score=c=>Number(c.unlocked)*4+c.normal.reduce((sum,x,i)=>sum+x*here.normal[i],0);
  const soil=s.cells.filter(c=>!c.isWater&&c.treeId===null&&(c.unlocked||c.neighbors.some(i=>s.cells[i].unlocked)));
  soil.sort((a,b)=>score(b)-score(a));
  if(!soil.length)return toast('No reachable soil. Claim a coast.');
  view.faceGrove(game,soil[0].id);
  render();
}
$('seek').onclick=seek;
$('hold').onclick=pause;
function start(){game.start();view.faceGrove(game);render()}
function restart(){menu.index=-1;manual=false;last=performance.now();game.reset();game.start();view.faceGrove(game);lastEventCount=0;render()}
function primary(){if(game.snapshot().mode!=='play')return;game.action('primary');render()}
function water(){if(game.snapshot().mode!=='play')return;game.action('water');render()}
function rain(){if(game.snapshot().mode!=='play')return;game.action('rain');render()}
function cycle(dir=1){game.action('cycle-species',{direction:dir});render()}
function pause(){menu.index=-1;game.pause();render()}
function rotate(dx,dy){view.rotate(dx,dy);view.focusCenter(game);render()}

$('play').onclick=start;$('resume').onclick=pause;$('restart').onclick=restart;$('resultRestart').onclick=restart;$('primary').onclick=primary;$('water').onclick=water;$('rain').onclick=rain;$('species').onclick=()=>cycle(1);speciesButtons.forEach((b,i)=>b.onclick=()=>{const s=game.snapshot();game.action('cycle-species',{direction:i-s.selectedSpecies});render()});
function cabinetKey(code,s){
  if(code==='Space'){
    if(s.mode!=='play'){
      menu.index=-1;
      if(s.mode==='title')start();else if(s.mode==='result')restart();else pause();
    }else if(menu.index>=0){
      const use=[seek,cycle,water,rain,pause][menu.index];menu.index=-1;use();
    }else primary();
    return true;
  }
  if(code==='Enter'){
    if(s.mode==='play'){menu.index=menu.index===-1?0:-1;render()}
    return true;
  }
  if(menu.index<0)return false;
  const direction={KeyA:-1,KeyW:-1,KeyD:1,KeyS:1}[code];
  if(direction){menu.index=(menu.index+direction+tools.length)%tools.length;render()}
  return true;
}
if(!direct)listen('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.repeat&&!e.code.startsWith('Arrow'))return;const s=game.snapshot();if(embedded&&cabinetKey(e.code,s))return;if(e.code==='Enter'&&s.mode==='title'){start();return}if(e.code==='Enter'&&s.mode==='result'){restart();return}if(e.code==='Escape'){if(['play','pause'].includes(s.mode))pause();return}if(e.code==='KeyR'){restart();return}if(s.mode!=='play')return;if(e.code==='KeyF')seek();if(e.code==='ArrowLeft'||e.code==='KeyA')rotate(-.12,0);if(e.code==='ArrowRight'||e.code==='KeyD')rotate(.12,0);if(e.code==='ArrowUp'||e.code==='KeyW')rotate(0,-.09);if(e.code==='ArrowDown'||e.code==='KeyS')rotate(0,.09);if(['Space','Enter'].includes(e.code))primary();if(e.code==='KeyB')cycle(1);if(e.code==='KeyX')water();if(e.code==='KeyY')rain();if(/^Digit[1-4]$/.test(e.code)){const target=Number(e.code.at(-1))-1,cur=game.snapshot().selectedSpecies;game.action('cycle-species',{direction:target-cur});render()}});
listen('blur',()=>{if(game.snapshot().mode==='play'){game.pause();render()}});
const resize=()=>{if(!signal.aborted){view.resize();render()}};
if(direct){observer=new ResizeObserver(resize);observer.observe(canvas)}
else listen('resize',resize);

let gpPrev={};if(!embedded&&!direct){function pollGamepad(){const gp=navigator.getGamepads?.()[0];if(gp){const ax=gp.axes?.[0]||0,ay=gp.axes?.[1]||0;if(Math.abs(ax)>.35||Math.abs(ay)>.35)rotate(ax*.028,ay*.022);const pressed=i=>!!gp.buttons?.[i]?.pressed,edge=(i,name)=>{const p=pressed(i),was=gpPrev[name];gpPrev[name]=p;return p&&!was};const mode=game.snapshot().mode;if(edge(0,'a')){if(mode==='title'||mode==='result')restart();else primary()}if(edge(1,'b'))cycle(1);if(edge(2,'x'))water();if(edge(3,'y'))rain();if(edge(9,'start'))pause()}padId=requestAnimationFrame(pollGamepad)}padId=requestAnimationFrame(pollGamepad);}

function advance(seconds){manual=true;const end=performance.now()+Math.max(0,seconds)*1000;let left=seconds;while(left>1e-9&&game.snapshot().mode==='play'){const dt=Math.min(.05,left);engine.tick(dt);left-=dt}render();return game.snapshot()}
if(!direct)window.Arboria={
  start, restart, pause, primary, water, rain, cycleSpecies:cycle, select:cellId=>{game.select(cellId);render();return game.snapshot()}, action:(type,payload)=>{const out=game.action(type,payload);render();return out}, advance, snapshot:()=>game.snapshot(), ready:true,
};
view.resize();render();
function frame(now){if(!manual&&game.snapshot().mode==='play'){engine.tick(Math.max(0,Math.min(.1,(now-last)/1000)));render()}else if(embedded)render();last=now;frameId=requestAnimationFrame(frame)}frameId=requestAnimationFrame(frame);
function input(action,x=0,y=0){
  if(signal.aborted)return false;
  const {mode}=game.snapshot();
  if(action==='primary'&&mode!=='play'){
    enable();
    if(mode==='title')start();else if(mode==='pause')pause();else restart();
    return true;
  }
  if(action==='restart'){enable();restart();return true}
  if(action==='pause'&&['pause','play'].includes(mode)){pause();return true}
  if(mode!=='play'||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(embedded&&action==='secondary'){
    menu.index=menu.index===-1?0:-1;
    render();
    return true;
  }
  if(embedded&&menu.index>=0){
    if(action==='primary'){
      const use=[seek,cycle,water,rain,pause][menu.index];
      menu.index=-1;
      use();
    }else if(action==='rotate'&&(x||y)){
      const direction=Math.sign(Math.abs(x)>Math.abs(y)?x:y);
      menu.index=(menu.index+direction+tools.length)%tools.length;
      render();
    }else return false;
    return true;
  }
  const clamp=v=>Math.max(-1,Math.min(v,1));
  switch(action){
    case 'primary':primary();break;
    case 'water':water();break;
    case 'rain':rain();break;
    case 'cycle-species':cycle(x<0?-1:1);break;
    case 'seek':seek();break;
    case 'rotate':rotate(clamp(x)*.12,clamp(y)*.09);break;
    case 'zoom':view.zoomBy(clamp(x)*.1);render();break;
    default:return false;
  }
  return true;
}
return {canvas,input,snapshot:()=>structuredClone(game.snapshot()),dispose(){
  if(signal.aborted)return;
  lifecycle.abort();observer?.disconnect();
  cancelAnimationFrame(frameId);cancelAnimationFrame(padId);clearTimeout(toastTimer);
  for(const button of root.querySelectorAll('button'))button.onclick=null;
  closeSound();view.dispose?.();
}};
}
