import {fresh,direction,moveScreen,examine,capture} from './model.mjs';
const $=id=>document.getElementById(id);
const grooves=['M179 135l29-24 27 7 18 34','M263 157l45-46 30 7 18 42','M367 155l27-30 29-17 23 23'];
const shadows=['M195 162l40-21 22 26 40 7','M279 175l30-40 40 35 22-4','M334 184l40-27 44 3 42-23'];
const bearings=['NW','N','NE','SE','S','SW'];
const last={
 none:'Inspect the groove and shadow before spending a frame.',
 masked:'The shade covered the cut. One frame spent.',
 shadow:'The false shadow ruined the photo. One frame spent.',
 duplicate:'That cut was already filed. One frame spent.',
 recorded:'Clean cut recorded.'
};
let s=fresh();
function draw(){
 const q=examine(s);
 const cue=q.traced ? (q.falseShadow?'Groove and false shadow':q.known?'Groove already recorded':'Clear groove'):'Cut hidden by the shade';
 $('cue').textContent=cue;
 $('scene-desc').textContent=cue+'. Lamp '+bearings[s.lamp]+', shade '+(s.screen+1)+'.';
 $('groove').setAttribute('d',q.traced?grooves[q.cut]:'');
 $('shadow').setAttribute('d',q.falseShadow?shadows[q.cut]:'');
 $('screen').setAttribute('transform','translate('+[159,257,356][s.screen]+' 0)');
 $('lamp').setAttribute('cx',[129,215,301,487,397,316][s.lamp]);
 $('beam').setAttribute('cx',[202,308,400,231,327,431][s.lamp]);
 $('bearing').textContent=bearings[s.lamp];
 $('position').textContent=(1+s.screen)+' / 3';
 $('film').textContent=s.film+' / 4 frames left';
 $('plates').textContent=[0,1,2].map(i=>'Cut '+(i+1)+': '+((s.record&(1<<i))?'filed':'open')).join(' · ');
 $('message').textContent=s.phase==='won'?'Survey complete. All three cuts recorded.':s.phase==='lost'?last[s.last]+' Out of film. Restart to try again.':last[s.last];
 for(const id of ['left','right','up','down','shot'])$(id).disabled=s.phase!=='survey';
}
const acts={left:()=>direction(s,-1),right:()=>direction(s,1),up:()=>moveScreen(s,-1),down:()=>moveScreen(s,1),shot:()=>capture(s),reset:fresh};
function act(id){s=acts[id]();draw();}
for(const id of Object.keys(acts))$(id).addEventListener('click',()=>act(id));
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'shot',r:'reset',R:'reset'};
document.addEventListener('keydown',e=>{
 const id=keys[e.key];if(!id||(id==='shot'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(!e.repeat)act(id);
});
draw();
