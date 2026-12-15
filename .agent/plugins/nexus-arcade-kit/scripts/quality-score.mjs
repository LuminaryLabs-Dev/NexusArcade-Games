import assert from 'node:assert/strict';
import {text} from './scope-contract.mjs';
export const weights={enjoyment:20,replayability:15,interactionDepth:15,progression:10,strategicDiversity:10,feedback:10,balance:5,visualIdentity:5,audio:5,performance:5};
export const classify=n=>['Prototype','Functional','Playable','Developed','Polished','Production candidate','Premium candidate'][[50,65,75,85,90,95].filter(k=>n>=k).length];
export function score(ratings,runIds,human){
 let sum=0,coverage=0;const categories={};
 for(const [k,r] of Object.entries(ratings)){
  assert(Object.hasOwn(weights,k),'Unknown score '+k);
  assert(k!=='enjoyment'||human,'Enjoyment requires observed human play');
  assert(Number.isFinite(r.score)&&r.score>=0&&r.score<=100);
  assert(runIds.has(r.run),'Unobserved run');text(r.observation,k);
  categories[k]=r.score;sum+=r.score*weights[k];coverage+=weights[k];
 }
 const total=coverage===100?Math.round(sum)/100:null;
 return {categories,coverage,total,classification:total===null?'Incomplete':classify(total)};
}
