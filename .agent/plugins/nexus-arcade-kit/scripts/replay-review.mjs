import assert from 'node:assert/strict';
import {text,list} from './scope-contract.mjs';
function distribution(xs){const d=Object.create(null);for(const k of xs)d[k]=(d[k]??0)+1;return {...d}}
export function replay(s,t){
 const ids=new Set(),groups=new Map(),restarts=[],intervals=[],rewards=[],actions=[],choices=[],failed=[],discoveries=[],abandonment=[];
 let recovered=0,changedRetries=0,stability=0,completed=0,practice=0;
 text(s.progressKey);list(s.outcomes.success,'success');list(s.outcomes.failure,'failure');
 for(const r of [...t.runs].sort((a,b)=>a.wallStart-b.wallStart)){
  text(r.id);assert(!ids.has(r.id),'Duplicate run');ids.add(r.id);text(r.group);text(r.strategy);text(r.start.pattern);
  const last=groups.get(r.group)?.at(-1);
  assert(Number.isFinite(r.wallStart)&&r.wallStart>=0&&Number.isFinite(r.wallMs)&&r.wallMs>0);
  const win=s.outcomes.success.includes(r.end.state),loss=s.outcomes.failure.includes(r.end.state);
  if(win||loss)completed++;else abandonment.push({run:r.id,at:r.end.t});
  if(loss)failed.push(r.end.state);
  assert(r.events.length>=2);assert.deepEqual(r.events.at(-1),r.end,'Final state missing from trace');
  for(const key of ['events','actions']){
   let lastTime=0;
   for(const e of r[key]){
    assert(Number.isFinite(e.t)&&e.t>=lastTime&&e.t<=r.end.t,'Run clock');
    if(key==='actions'){text(e.key);assert(e.after?.t>=e.t);if(lastTime)intervals.push(e.t-lastTime)}
    else assert(Number.isFinite(e[s.progressKey]),'Missing objective state');
    lastTime=e.t;
   }
  }
  if(r.actions.length)actions.push(r.actions[0].t);
  const reward=r.events.find(e=>e[s.progressKey]>r.start[s.progressKey]);
  if(reward&&r.actions.length)rewards.push(reward.t);
  if(last){
   assert(r.wallStart>=last.wallStart+last.wallMs,'Overlapping sessions');
   if(r.restartMs!=null){
    assert(Number.isFinite(r.restartMs)&&r.restartMs>=0&&r.restartMs<=r.wallMs);restarts.push(r.restartMs);
    if(last.start.pattern!==r.start.pattern)changedRetries++;
    if(s.outcomes.failure.includes(last.end.state)&&win&&r.actions.length)recovered++;
   }
  }else assert(r.restartMs==null,'Retry without previous run');
  if(r.practice){practice++;if(r.practice.pattern===r.start.pattern&&r.practice[s.progressKey]===r.start[s.progressKey])stability++}
  if(!last)groups.set(r.group,[]);groups.get(r.group).push(r);
  choices.push(...(r.upgrades??[]));discoveries.push(...(r.discoveries??[]));
 }
 const human=t.kind==='human',eligible=human?t.runs.filter(r=>typeof r.voluntaryReplay==='boolean'):[],first=actions[0]??null;
 return {ids,metrics:{completed,recovered,changedRetries,practice,stableRestarts:stability,failures:failed.length,
  consecutiveRuns:Math.max(0,...[...groups.values()].map(g=>g.length)),firstActionSeconds:first,firstRewardSeconds:rewards[0]??null,
  maxRestartMs:restarts.length?Math.max(...restarts):null,crashes:t.errors.length},
  decisionIntervals:intervals.map(n=>+n.toFixed(3)),restartMs:restarts,durationMs:t.elapsedMs,strategies:distribution(t.runs.map(r=>r.strategy)),
  upgradeDistribution:distribution(choices),failureDistribution:distribution(failed),newInteractions:[...new Set(discoveries)],abandonment,
  voluntaryReplayRate:eligible.length?eligible.filter(r=>r.voluntaryReplay).length/eligible.length:null};
}
