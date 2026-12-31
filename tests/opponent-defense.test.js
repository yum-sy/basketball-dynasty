import test from 'node:test';
import assert from 'node:assert/strict';
import {baseCoverage,respondToRun} from '../src/opponent-defense.js';
import {createGame,command} from '../src/game.js';
import {rules} from '../src/rules.js';

test('the same guards can switch with mobile bigs or protect a slower center',()=>{
 const players=['PG','SG','SF','PF','C'].map(pos=>({pos,ovr:75,attributes:{speed:78}}));
 assert.equal(baseCoverage(players,2020),'Switch Defense');
 players[4].attributes.speed=50;
 assert.equal(baseCoverage(players,2020),'Drop Coverage');
 assert.equal(baseCoverage(players.slice(0,3),2020),'Man to Man');
});
test('the defensive read reacts to actual baskets rather than repeated missed attempts',()=>{
 const events=Array.from({length:10},(_,i)=>({side:0,type:i<5?'make':'miss',playerId:i%3+1,shotType:'threePoint',court:{offense:'Five Out'}}));
 const read=()=>respondToRun('Man to Man',{events});
 assert.equal(read(),'3-2 Zone');
 for(const e of events)e.shotType='layup';
 assert.equal(read(),'Drop Coverage');
 for(const e of events)e.playerId=1;
 assert.equal(read(),'Double Team');
 for(const e of events)e.type='miss';
 assert.equal(read(),'Man to Man');
});
test('fixed pick and roll sees multiple reproducible defenses and valid offenses',()=>{
 const defenses=new Set();
 for(let i=0;i<32;i++){
   const s=createGame('legendary','ATL',55+i);
   const {aiTactics}=command(s,'startMatch');
   assert.deepEqual(command(s,'startMatch').aiTactics,aiTactics);
   assert.ok(rules.offense.includes(aiTactics.offense));
   assert.ok(rules.defense.includes(aiTactics.defense));
   defenses.add(aiTactics.defense);
 }
 assert.ok(defenses.size>=3);
});
