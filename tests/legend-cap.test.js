import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeLegendPlayer} from '../src/legend-cap.js';
import {createGame,command} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';

function oldBoost(p){
  p.stars=5;p.potential=100;
  p.baseAttributes={...p.attributes,passing:92,threePoint:40};
  p.baseOvr=80;
  p.growth=60;
  p.specialization={passing:20,threePoint:-50};
  p.attributes={...p.attributes,passing:180,threePoint:55};
  p.ovr=143;
  return p;
}

test('legacy development keeps uncapped skills and discards overflow before the next decline',()=>{
  const p=oldBoost(createGame('legendary','ATL',64).roster[0]);
  const base={...p.baseAttributes};
  normalizeLegendPlayer(p);
  assert.deepEqual(p.baseAttributes,base);
  assert.equal(p.attributes.passing,100);
  assert.equal(p.attributes.threePoint,55);
  assert(p.ovr<=100);
  const retained=key=>p.baseAttributes[key]+p.growth+(p.specialization[key]??0);
  assert(Math.abs(retained('passing')*1.1-100)<1e-8);
  assert(Math.abs(retained('threePoint')*1.1-55)<1e-8);
  assert((p.baseOvr+p.growth)*1.1<=100+1e-8);
  const normalized=structuredClone(p);
  normalizeLegendPlayer(p);
  assert.deepEqual(p,normalized);
  p.growth-=5;
  assert(Math.round(retained('passing')*1.1)<100);
});

test('both save formats migrate Legendary live and previous players and pending cards without replaying results',()=>{
  const s=command(createGame('legendary','BOS',72),'startMatch');
  s.lastMatch=structuredClone(s.match);
  s.lastMatch.score=[112,108];
  s.history.push({score:[112,108]});
  oldBoost(s.roster[0]);
  for(const match of [s.match,s.lastMatch])for(const side of match.sides)oldBoost(side[0]);
  const pending=structuredClone(s.roster[1]);
  pending.attributes.potential=pending.potential=127;
  pending.attributes.speed=pending.ovr=115;
  s.pending=[pending];
  const original=structuredClone(s);
  for(const data of [exportSave(s),JSON.stringify({game:'basketball-dynasty',schemaVersion:0,state:s})]){
    const current=importSave(data);
    assert.deepEqual(importSave(exportSave(current)),current);
    for(const p of [current.roster[0],...current.pending,...current.match.sides.flat(),...current.lastMatch.sides.flat()]){
      assert(p.ovr<=100 && Object.values(p.attributes).every(value=>value<=100));
    }
    assert.equal(current.pending[0].potential,100);
    assert.deepEqual(current.match.box,s.match.box);
    assert.deepEqual(current.lastMatch.score,[112,108]);
    assert.deepEqual(current.history,s.history);
    assert.equal(current.rng,s.rng);
  }
  assert.deepEqual(s,original);
});

test('Career saves retain their own progression ledger',()=>{
  const s=command(createGame('career','BOS',72),'emergency');
  oldBoost(s.roster[0]);
  assert.deepEqual(importSave(exportSave(s)),s);
});

test('Gobert and Curry retain their season-specific three-point ceilings after repeated shooting rewards and reload',async()=>{
  const {legendaryPool}=await import('../src/legend-rosters.js');
  const {snapshot}=await import('../src/league.js');
  const {attributeCeiling}=await import('../src/training-caps.js');
  const {rewardGrowthTargets}=await import('../src/game.js');
  for(const [team,name,start,cap] of [['UTA','Rudy Gobert',40,45],['GSW','Stephen Curry',92,100]]){
    let s=createGame('legendary',team,18);
    const card=legendaryPool(team).find(p=>p.year===2020&&p.name===name);
    s.roster[0]=snapshot(card,s);
    assert.equal(card.attributes.threePoint,start);
    assert.equal(attributeCeiling(s.roster[0],'threePoint'),cap);
    for(let i=0;i<100;i++){
      s.reward={won:true,category:'shooting',offers:['growth']};
      if(rewardGrowthTargets(s).some(p=>p.id===card.id))s=command(s,'reward',{choice:'growth',id:card.id});
      else assert.throws(()=>command(s,'reward',{choice:'growth',id:card.id}));
      if(i===49)s=importSave(exportSave(s));
    }
    assert.equal(s.roster[0].attributes.threePoint,cap);
    assert.equal(attributeCeiling(s.roster[0],'threePoint'),cap);
    assert.equal(card.attributes.threePoint,start);
  }
});
