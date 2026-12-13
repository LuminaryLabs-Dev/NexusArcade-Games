if(window.frameElement?.classList.contains('arcade-game')){
 let started=false;
 document.getElementById('start').addEventListener('click',()=>{started=true});
 window.addEventListener('keydown',e=>{
  if(e.isTrusted||e.target!==window)return;
  const action={KeyA:'left',KeyD:'right',KeyW:'desk',KeyS:'aisle',Space:started?'release':'start',Enter:'start'}[e.code];
  if(action)document.getElementById(action).click()
 })
}
