// Pure time-advanced workshop model. Its clock is supplied by the host.
const job=(id,name,min,max,seconds,reward,rise)=>Object.freeze({id,name,min,max,ms:seconds*1000,reward,rise});
export const shifts=Object.freeze([
 {name:'First shift',heat:16,capMs:30000,jobs:[
  job('washer','Brass washer',0,32,4,10,22),job('knob','Knob blank',33,53,5,22,19),
  job('clip','Spring clip',49,70,5,29,21),job('hinge','Hinge pin',25,49,4,16,18),job('collar','Copper collar',68,89,6,36,15)
 ]},
 {name:'Rush order',heat:28,capMs:34000,jobs:[
  job('latch','Steel latch',20,50,5,20,22),job('cog','Cog blank',42,58,6,30,18),job('rim','Bearing rim',55,80,7,40,20),
  job('cam','Focus cam',73,94,4,48,13),job('key','Spare key',24,47,3,15,12),job('cap','Seal cap',46,67,5,25,21)
 ]},
].map(s=>Object.freeze({...s,jobs:Object.freeze(s.jobs)})));
export function create(index=0){
 const s=shifts[index];return {index,t:0,heat:s.heat,queue:[...s.jobs],score:0,good:0,scrap:0,action:null,ended:false,last:'Pick a job with a heat band that fits.'};
}
export function begin(s,id){
 if(s.action||s.ended)return false;
 const j=s.queue.find(x=>x.id===id);if(!j)return false;
 s.action={job:j,end:s.t+j.ms,inBand:s.heat>=j.min&&s.heat<=j.max};s.last='Cutting '+j.name+'.';return true;
}
export function vent(s){
 if(s.action||s.ended||s.heat===0)return false;
 s.action={job:null,end:s.t+3000};s.last='Vent open. Cooling.';return true;
}
export function advance(s,time){
 if(s.ended||!Number.isFinite(time)||time<s.t)return;
 const cap=shifts[s.index].capMs;s.t=Math.min(time,cap);
 if(s.action&&s.action.end<=s.t){
  const {job,inBand}=s.action;s.action=null;
  if(job){
   s.queue=s.queue.filter(j=>j.id!==job.id);
   s.heat=Math.min(100,s.heat+job.rise);
   if(inBand){s.good++;s.score+=job.reward;s.last=job.name+' finished · +'+job.reward;}
   else{s.scrap++;s.last=job.name+' scrapped · starting heat out of band.';}
  }else{s.heat=Math.max(0,s.heat-22);s.last='Vent closed · heat '+s.heat+'.';}
 }
 if(s.t===cap||!s.queue.length){s.ended=true;s.action=null;}
}
