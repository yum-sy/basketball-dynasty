import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {assemble} from '../src/league.js';
import {overall} from '../src/data.js';
import {attributeCeiling,trainingPotential,trainingRoom} from '../src/training-caps.js';

function fixture(){
  const s=createGame('career','BOS',113);
  const [p]=assemble(s,s.team);
  s.roster=[p];
  p.attributes=Object.fromEntries(Object.keys(p.attributes).map(key=>[key,60]));
  Object.assign(p.attributes,{midrange:77,threePoint:82,potential:75});
  p.potential=75;
  p.ovr=p.baseOvr=overall(p.attributes,p.pos);
  p.baseAttributes={...p.attributes};
  p.growth=0;
  p.age=20;
  return s;
}
// Seed 1972 opens with a roll below .01, even at the minimum training odds.
function succeed(s,category){
  s.rng=1972;
  s.trainingDay++;
  const p=s.roster[0];
  p.fatigue=0;
  return command(s,'train',{id:p.id,category,intensity:'high'});
}
test('One shooter reaches individual drill ceilings while other areas still have headroom',()=>{
  let s=fixture();
  const keys=['midrange','threePoint','freeThrow'];
  const caps=Object.fromEntries(keys.map(key=>[key,attributeCeiling(s.roster[0],key)]));
  assert(caps.threePoint>caps.freeThrow);
  for(let i=0;i<100 && trainingRoom(s.roster[0],keys);i++)s=succeed(s,'shooting');
  assert.equal(trainingRoom(s.roster[0],keys),0);
  assert(trainingRoom(s.roster[0],[])>0);
  for(const key of keys){
    assert.equal(s.roster[0].attributes[key],caps[key]);
    assert.equal(attributeCeiling(s.roster[0],key),caps[key]);
  }
  s=JSON.parse(JSON.stringify(s));
  for(let i=0;i<100 && trainingRoom(s.roster[0],[]);i++)s=succeed(s,'general');
  assert.equal(s.roster[0].ovr,trainingPotential(s.roster[0]));
  for(const key of keys)assert.equal(s.roster[0].attributes[key],caps[key]);
});
test('A previous above-cap skill is retained, and duplicate stars keep their separate benefit',()=>{
  let s=fixture();
  let p=s.roster[0];
  p.specialization={threePoint:17};
  p.attributes.threePoint=99;
  p.ovr=overall(p.attributes,p.pos);
  assert.equal(attributeCeiling(p,'threePoint'),99);
  s=succeed(s,'general');
  p=s.roster[0];
  assert.equal(p.attributes.threePoint,99);
  // Legacy saves may already have passed the newly enforced potential.
  p.potential=p.ovr-2;
  assert.equal(trainingRoom(p,[]),0);
  const current=p.ovr;
  s.pending=[{...p}];
  s=command(s,'sign',{action:'star'});
  assert(s.roster[0].ovr>=current);
  assert.equal(s.roster[0].stars,2);
  assert.equal(trainingRoom(s.roster[0],[]),0);
});
