export const palette=Object.freeze([
 {name:'Amber',color:'#f7ad55',symbol:'●'}, {name:'Teal',color:'#51c6b4',symbol:'▲'}, {name:'Lilac',color:'#b49bea',symbol:'◆'}]);
const make=(title,witness,borders)=>Object.freeze({
 title, rows:witness.length/3, count:witness.length, witness:Object.freeze(witness),
 borders:Object.freeze(borders.map(([a,b])=>Object.freeze({a,b,same:witness[a]===witness[b]})))
});
export const boards=Object.freeze([
 make('Canal Ward',[0,0,1,2,1,1],[[0,1],[1,2],[0,3],[1,4],[4,5],[2,5]]),
 make('Hill District',[0,1,1,0,2,1,2,2,0],[[0,1],[1,2],[0,3],[1,4],[2,5],[3,4],[4,5],[3,6],[4,7],[6,7],[7,8]])
]);
export function borderStatus(colors,border){
 const a=colors[border.a], b=colors[border.b];
 return a===null||b===null?'open':(a===b)===border.same?'locked':'conflict';
}
export const won=(board,colors)=>colors.length===board.count&&colors.every(id=>Number.isInteger(id)&&id>=0&&id<palette.length)&&board.borders.every(b=>borderStatus(colors,b)==='locked');
export function createRun(index=0){return {index,colors:Array(boards[index].count).fill(null),selected:0,moves:0,history:[]}}
export function select(run,index){
 if(Number.isInteger(index)&&index>=0&&index<run.colors.length)run.selected=index;
}
export function assign(run,id){
 if(!Number.isInteger(id)||id<0||id>=palette.length||won(boards[run.index],run.colors)||run.colors[run.selected]===id)return false;
 run.history.push({at:run.selected,old:run.colors[run.selected]});
 run.colors[run.selected]=id;run.moves++;return true;
}
export function undo(run){
 const prev=run.history.pop();if(!prev)return false;
 run.colors[prev.at]=prev.old;run.selected=prev.at;run.moves=Math.max(0,run.moves-1);return true;
}
