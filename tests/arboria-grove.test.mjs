import test from 'node:test';
import assert from 'node:assert/strict';
import {createArboriaGame} from '../games/arboria-planet-of-roots/source/src/core.mjs';
import {createArboriaView} from '../games/arboria-planet-of-roots/source/src/view.mjs';

test('opening and rotating select soil without planting or claiming',()=>{
  const canvas={
    getContext:()=>({}),addEventListener(){},
    getBoundingClientRect:()=>({width:800,height:600})
  };
  for(const seed of [76123,5,37,210,999]){
    const game=createArboriaGame({seed});
    let picks=0;
    const view=createArboriaView(canvas,{onSelect:id=>{
      picks++;game.select(id);game.action('primary');
    }});
    game.start();
    const home=game.snapshot().startingCells[0];
    view.faceGrove(game);
    assert.equal(view.focusCenter(game),home);
    view.rotate(.65,.1);
    assert.notEqual(view.focusCenter(game),home);
    assert.equal(picks,0);
    assert.equal(game.snapshot().energy,120);
    assert.equal(game.snapshot().cells.filter(c=>c.unlocked).length,3);
    view.faceGrove(game);
    view.focusCenter(game);
    assert.equal(view.pick(400,300),home);
    assert.equal(picks,1);
    assert.equal(game.snapshot().energy,100);
    assert.equal(game.snapshot().trees.length,1);
  }
});
