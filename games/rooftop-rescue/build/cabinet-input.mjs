if (window.frameElement?.classList.contains('arcade-game')) {
 const start = document.getElementById('start');
 let started = false;
 start.addEventListener('click',()=>{started=true});
 for(const type of ['keydown','keyup']) window.addEventListener(type,e=>{
  if(e.isTrusted || e.target!==window)return;
  if(e.code==='KeyE'&&type==='keydown'&&!started){start.click();return}
  document.dispatchEvent(new KeyboardEvent(type,{code:e.code,key:e.key,bubbles:true,cancelable:true}));
 });
}
