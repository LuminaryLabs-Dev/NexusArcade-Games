import {crews,sites,inspect,advance,fresh,maxFiles} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene');
const colors=['#4c4d7b','#8f3924','#246556'], bearing={N:'North',E:'East',S:'South',W:'West'};
const screen=([x,y])=>[73+x*37,33+y*37];
let s=fresh();
function draw(){
 const {routes}=inspect(s.turn),ready=s.phase==='ready';const order=[0,1,2].filter(i=>i!==s.active).concat(s.active);
 $('paths').innerHTML=order.map(i=>`<path d="${routes[i].path.map((xy,j)=>(j?'L':'M')+screen(xy).join(' ')).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="${i===s.active?5:3}" stroke-opacity="${i===s.active?1:.65}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${['none','8 4','2 5'][i]}"/>`).join('');
 $('landmarks').innerHTML=sites.map((z,i)=>`<g transform="translate(${screen(z.xy).join(' ')})"><path d="M0-9 9 0 0 9-9 0Z" fill="#fbd18d" stroke="#64513d" stroke-width="2"/><text y="${i===1?-13:21}">${z.name}</text></g>`).join('');
 $('origins').innerHTML=crews.map((crew,i)=>`<g transform="translate(${screen(crew.origin).join(' ')})"><circle r="${i===s.active?12:9}" fill="#f4e1ac" stroke="${colors[i]}" stroke-width="3"/><text y="5">${i+1}</text></g>`).join('');
 const c=crews[s.active],q=routes[s.active],end=q.site>=0?sites[q.site].name:q.inside?'No marked site':'Off the map';
 $('map-line').textContent=c.name+' → '+end;
 $('report').textContent=`${c.name} reports ${c.report.map(p=>p.join('')).join(' · ')}. Plotted ${q.legs.map(p=>p.join('')).join(' · ')} (${s.turn[s.active]*90}° clockwise).`;
 $('reading').textContent=s.reading?`Calibration: ${crews[s.reading.crew].name} first walked ${bearing[s.reading.bearing]}.`:'One calibration available for the selected crew.';
 $('status').textContent=s.phase==='won'?'Filed. All three sites located.':s.phase==='lost'?'Both filings rejected. Restart the survey.':s.last==='rejected'?('Rejected. '+(maxFiles-s.files)+' filing left.'):((maxFiles-s.files)+' filings left. Trace all three crews.');
 for(let i=0;i<3;i++){$('crew'+i).setAttribute('aria-pressed',i===s.active);$('crew'+i).disabled=!ready;}
 for(const k of ['left','right','file'])$(k).disabled=!ready;$('calibrate').disabled=!ready||!!s.reading;
 Object.assign(scene.dataset,{active:s.active,phase:s.phase,turn:s.turn.join(','),ends:routes.map(z=>z.end.join(':')).join(','),sites:routes.map(z=>z.site).join(','),files:s.files,reading:s.reading?.bearing??'',last:s.last});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(let i=0;i<3;i++)$('crew'+i).onclick=()=>act(i);
for(const k of ['left','right','file','calibrate','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={Digit1:0,Digit2:1,Digit3:2,ArrowLeft:'left',ArrowRight:'right',KeyC:'calibrate',Enter:'file',KeyR:'restart'}[e.code];
 if(k===undefined||(e.code==='Enter'&&e.target instanceof HTMLButtonElement&&!e.repeat))return;
 e.preventDefault();if(!e.repeat)act(k);
});
draw();
