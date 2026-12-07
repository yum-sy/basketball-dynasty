import test from "node:test";
import assert from "node:assert/strict";
import {playerHighlights} from "../src/player-highlights.js";

const row = (stats={})=>({pts:0,reb:0,ast:0,stl:0,blk:0,...stats});
test("marks thresholds on the credited scorer and passer only on the crossing play",()=>{
  const state={records:{one:{pts:989}}};
  const match={sides:[[{id:"A",name:"A",identityId:"one"},{id:"B",name:"B"}],[]],
    box:[{A:row({pts:12,reb:10}),B:row({pts:10,reb:12,ast:10})},{}]};
  const event={side:0,playerId:"A",points:3,assistId:"B",type:"make"};
  const hits=playerHighlights(state,match,event);
  assert.deepEqual(hits.map(h=>[h.playerId,h.kind,h.value]),[
    ["A","doubleDouble",undefined],["A","careerMilestone",1000],["B","tripleDouble",undefined]]);
  match.box[0].A.pts+=3;match.box[0].B.ast++;
  assert.deepEqual(playerHighlights(state,match,event),[]);
});
test("a defender who both blocks and rebounds earns one game record; opponents have no club career ledger",()=>{
  const match={sides:[[],[{id:"B",identityId:"one",name:"Center"}]],
    box:[{}, {B:row({pts:16,blk:10,reb:10})}]};
  const event={side:0,points:0,type:"block",defenderId:"B",reboundSide:1,rebounderId:"B"};
  assert.deepEqual(playerHighlights({records:{one:{blk:90}}},match,event).map(h=>[h.kind,h.name]),[["tripleDouble","Center"]]);
});
