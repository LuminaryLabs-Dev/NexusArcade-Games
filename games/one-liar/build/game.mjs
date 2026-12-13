import {boards,verdict} from './model.mjs';
const $=id=>document.getElementById(id),room=$('room');
const art={
 Key:['#ebbc70','M20 5a7 7 0 1 0 0 14l0 12h4v-5h4v-4h-4v-3a7 7 0 0 0-4-14zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6z'],
 Badge:['#94c8b1','M20 3l5 5 8 1-1 7 3 6-7 4-3 7-5-3-6 3-3-7-7-4 4-6-1-7 8-1zm0 8-2 4-5 1 4 3-1 5 4-3 4 3-1-5 4-3-5-1z'],
 Comb:['#d5a48b','M4 9h32v7h-2v14h-3V16h-3v14h-3V16h-3v14h-3V16h-3v14h-3V16h-3v14H7V16H4z'],
 Bell:['#f3bc78','M12 14a8 8 0 0 1 6-7V4h4v3a8 8 0 0 1 6 7l2 8 4 3v3H6v-3l4-3zm3 16h10l-2 4h-6z'],
 Token:['#a5a8d2','M20 4a16 16 0 1 0 0 32 16 16 0 0 0 0-32zm0 5a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm-4 7h8v8h-8z'],
 Pin:['#e9b6b9','M13 6h14v5l-5 1 2 8 5 4v4h-8v8h-2v-8h-8v-4l5-4 2-8-5-1z'],
 Note:['#e9dfac','M8 5h17l8 8v22H8zm16 2v8h7zM12 19v2h16v-2zm0 5v2h16v-2zm0 5v2h11v-2z'],
 Brush:['#d2a084','M29 4q3-1 5 1t0 5l-12 15-7-7zM13 21l6 6-2 4q-3 6-12 3 4-2 4-6 0-4 4-7z'],
 Coin:['#e6c383','M20 4a16 16 0 1 0 0 32 16 16 0 0 0 0-32zm0 4a12 12 0 1 1 0 24 12 12 0 0 1 0-24zm-2 4h4v16h-4z'],
 Ring:['#a6d2d2','M20 1l6 6-3 4a13 13 0 1 1-6 0l-3-4zm0 14a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'],
};
let index=0,order=[],selected=null,lie=null,history=[],kind='playing',message='';
const slots=[],witnesses=[];
const current=()=>boards[index];
function setup(){
 order=[...current().items];selected=null;lie=null;history=[];kind='playing';message='Compare the slips, then choose the one that doesn’t fit.';
 $('tray').replaceChildren();$('witnesses').replaceChildren();slots.length=0;witnesses.length=0;
 for(let i=0;i<order.length;i++){
  const n=document.createElement('button');n.className='slot';n.type='button';n.dataset.slot=i;
  n.addEventListener('click',()=>pick(i));slots.push(n);$('tray').append(n);
 }
 current().clues.forEach(({label},i)=>{
  const li=document.createElement('li'),b=document.createElement('button'),tag=document.createElement('span'),copy=document.createElement('span');
  b.className='witness';b.type='button';b.dataset.witness=i;tag.className='number';tag.textContent=i+1;copy.textContent=label;
  b.append(tag,copy);li.append(b);$('witnesses').append(li);witnesses.push(b);
  b.addEventListener('click',()=>{if(kind!=='playing')return;lie=i;message=`Slip ${i+1} marked. You can change it before submitting.`;render();});
 });
 render();
}
function render(){
 $('case-number').textContent=`Case 0${index+1} / 0${boards.length}`;
 $('case-title').textContent=current().title;
 slots.forEach((n,i)=>{
  const name=order[i],[fill,d]=art[name];
  if(n.dataset.object!==name){
   n.dataset.object=name;
   n.innerHTML=`<span class="slot-no">${i+1}</span><svg viewBox="0 0 40 38" aria-hidden="true"><path d="${d}" fill="${fill}" fill-rule="evenodd" stroke="#15201a" stroke-width=".65" /></svg><span class="object-name">${name}</span>`;
  }
  n.setAttribute('aria-label',`Slot ${i+1}: ${name}`);n.setAttribute('aria-pressed',String(selected===i));n.disabled=kind!=='playing';
 });
 witnesses.forEach((b,i)=>{b.setAttribute('aria-pressed',String(lie===i));b.disabled=kind!=='playing';});
 $('undo').disabled=kind!=='playing'||!history.length;
 $('left').disabled=kind!=='playing'||selected===null||selected<=0;
 $('right').disabled=kind!=='playing'||selected===null||selected>=order.length-1;
 $('submit').disabled=kind==='won';
 $('submit').textContent=kind==='solved'?'Open next case':kind==='won'?'Both cases closed':'Submit tray + statement';
 $('result').textContent=message;$('result').dataset.kind=kind;
 Object.assign(room.dataset,{order:order.join(','),case:index,lie:lie??'',state:kind});
}
function swap(i,j,keep){
 if(i===j)return;
 history.push({order:[...order],selected});
 [order[i],order[j]]=[order[j],order[i]];selected=keep?j:null;
 message=`Swapped ${order[j]} and ${order[i]}.`;
}
function pick(i){
 if(kind!=='playing')return;
 if(selected===i){selected=null;message='Selection cleared.';}
 else if(selected!==null)swap(selected,i,false);
 else {selected=i;message=`Selected ${order[i]}. Choose another slot to swap.`;}
 render();
}
function shift(dx){if(kind!=='playing'||selected===null||!slots[selected+dx])return;swap(selected,selected+dx,true);render();}
function undo(){
 if(kind!=='playing'||!history.length)return;
 ({order,selected}=history.pop());message='Last move undone.';render();
}
function submit(){
 if(kind==='solved'){index++;setup();slots[0].focus({preventScroll:true});return;}
 if(kind!=='playing')return;
 if(lie===null){message='Mark one statement before submitting.';render();return;}
 const result=verdict(current(),order,lie);
 if(result==='solved'){
  kind=index===boards.length-1?'won':'solved';selected=null;
  message=kind==='won'?'Both cases closed. All ten objects are ready for collection.':'Tray verified. That was the one false statement.';
 }else message=result==='wrong-witness'?'The order fits. A different witness is wrong.':'That order doesn’t leave exactly one false statement.';
 render();if(kind==='won')$('retry').focus({preventScroll:true});
}
const reset=()=>{index=0;setup();};
$('left').onclick=()=>shift(-1);$('right').onclick=()=>shift(1);$('undo').onclick=undo;$('retry').onclick=reset;$('submit').onclick=submit;
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return;
 const k=e.key.toLowerCase();
 const move={arrowleft:()=>shift(-1),arrowright:()=>shift(1),z:undo,r:reset};
 if(/^[1-5]$/.test(k)){e.preventDefault();pick(Number(k)-1);}
 else if(Object.hasOwn(move,k)){e.preventDefault();move[k]();}
 else if(k==='enter'&&!e.target.matches?.('button,a')){e.preventDefault();submit();}
});
reset();room.dataset.ready='true';
