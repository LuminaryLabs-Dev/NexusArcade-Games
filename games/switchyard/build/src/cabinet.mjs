// The shared player calls this entry only for a cabinet mount.
export function connectBoard(){
 const view=window.switchyard.renderer;
 view.cabinet=true;
 view.resize();
}
