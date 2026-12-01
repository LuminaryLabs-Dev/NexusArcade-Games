const rule=(label,judge)=>Object.freeze({label,judge});
const before=(a,b)=>rule(a+' was to the left of '+b+'.',o=>o.indexOf(a)<o.indexOf(b));
const adjacent=(a,b)=>rule(a+' was beside '+b+'.',o=>Math.abs(o.indexOf(a)-o.indexOf(b))===1);
const at=(a,n)=>rule(a+' was in slot '+(n+1)+'.',o=>o[n]===a);
const between=(a,b,c)=>rule(a+' was somewhere between '+b+' and '+c+'.',o=>{
 const n=o.indexOf(a),l=o.indexOf(b),r=o.indexOf(c);
 return n>Math.min(l,r)&&n<Math.max(l,r);
});
export const boards=[
 {title:'After the matinee',items:['Token','Comb','Bell','Key','Badge'],
  clues:[at('Badge',1),before('Key','Badge'),before('Comb','Bell'),adjacent('Bell','Token'),at('Token',4),between('Comb','Badge','Bell'),before('Token','Key'),adjacent('Comb','Badge'),before('Bell','Token')]},
 {title:'Last train home',items:['Pin','Note','Brush','Coin','Ring'],
  clues:[at('Coin',0),adjacent('Note','Ring'),before('Pin','Note'),between('Brush','Coin','Ring'),at('Ring',4),adjacent('Pin','Brush'),before('Brush','Pin'),before('Coin','Ring'),before('Ring','Coin')]}
];
export const falseClues=(board,order)=>board.clues.flatMap(({judge},i)=>judge(order)?[]:[i]);
export function verdict(board,order,lie){
 if(order.length!==board.items.length||new Set(order).size!==board.items.length||!order.every(x=>board.items.includes(x)))return 'invalid-order';
 const m=falseClues(board,order);
 if(m.length!==1)return 'wrong-order';
 return m[0]===lie?'solved':'wrong-witness';
}
