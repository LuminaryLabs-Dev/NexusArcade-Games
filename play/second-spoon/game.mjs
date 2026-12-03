import {initial,error,step,orders} from './model.mjs';
const $=id=>document.getElementById(id);
let s=initial(),selected=0,pending=[],prev,acc=0,active=false,shown='';
function paint(){
 const deg=-s.angle*12,rad=deg*Math.PI/180;
 $('beam').setAttribute('transform',`rotate(${deg} 330 137)`);
 $('pan').setAttribute('transform',`translate(${330+238*Math.cos(rad)} ${137+238*Math.sin(rad)})`);
 $('coarse').setAttribute('transform',`translate(${307-s.coarse*42} 0)`);
 $('fine').setAttribute('transform',`translate(${353+s.fine*55} 0)`);
 $('coarse-btn').setAttribute('aria-pressed',selected===0);
 $('fine-btn').setAttribute('aria-pressed',selected===1);
 const settled=s.settled>=3,won=s.phase==='won',e=error(s);
 $('balance-label').textContent=won?'All orders weighed':`Order ${orders[s.order]} · Scale ${4*s.coarse-s.fine}`;
 $('order-top').textContent=won?'3 / 3 DONE':`ORDER ${s.order+1} / 3`;
 for(let i=0;i<3;i++){
  const node=$('order'+i);node.dataset.complete=i<s.order;node.textContent=`Order ${i+1}${i<s.order?' ✓':''}`;
 }
 const choice=`${selected?'Fine '+s.fine:'Coarse '+s.coarse} selected.`;
 const msg=won?'All three orders weighed. Reset to go again.':settled?`Level and steady. Weigh in. ${choice}`:e===0?`On target. Let the beam settle. ${choice}`:e>0?`Scale too high. Move coarse in or fine out. ${choice}`:`Scale too low. Move coarse out or fine in. ${choice}`;
 const status=s.last==='wait for a level beam'&&!settled&&!won?'Not ready. '+msg:msg;
 if(status!==shown){$('status').textContent=status;shown=status;}
 Object.assign(document.body.dataset,{tick:s.tick,phase:s.phase,order:s.order,coarse:s.coarse,fine:s.fine,settled:s.settled,angle:s.angle,last:s.last,selected});
}
function reset(){s=initial();selected=0;pending=[];active=false;acc=0;paint();}
function queue(act){if(s.phase==='won')return;if(pending.length<8)pending.push(act);active=true;}
function select(i){selected=i;paint();}
$('coarse-btn').onclick=()=>select(0);$('fine-btn').onclick=()=>select(1);
$('in').onclick=()=>queue({slider:selected,move:-1});$('out').onclick=()=>queue({slider:selected,move:1});
$('accept').onclick=()=>queue({accept:true});$('restart').onclick=reset;
window.addEventListener('keydown',e=>{
 if(!['KeyQ','KeyE','ArrowLeft','ArrowRight','Space','KeyR'].includes(e.code)||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyQ')select(0);else if(e.code==='KeyE')select(1);
 else if(e.code==='KeyR')reset();else if(e.code==='Space')queue({accept:true});
 else queue({slider:selected,move:e.code==='ArrowRight'?1:-1});
});
function render(now){acc+=Math.min(160,now-(prev??now));prev=now;
 if(active){while(acc>=70){acc-=70;s=step(s,pending.shift());paint();if(s.phase==='won'){active=false;break;}}}else acc=0;
 requestAnimationFrame(render);}
reset();requestAnimationFrame(render);
