if(window.frameElement?.classList.contains('arcade-game')){
 const board=document.getElementById('map');
 const arrows={KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'ArrowUp',KeyS:'ArrowDown'};
 let color=0;
 window.addEventListener('keydown',e=>{
  if(e.isTrusted||e.target!==window)return;
  if(e.code==='Space'&&!document.getElementById('next').hidden){document.getElementById('next').click();return}
  const key=arrows[e.code]||(e.code==='Space'?String(1+(color++%3)):e.code==='Enter'?'z':null);
  if(key)board.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:false,cancelable:true}));
 })
}
