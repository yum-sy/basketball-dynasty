import test from 'node:test';
import assert from 'node:assert/strict';
import {observedTactics,readCounter} from '../src/ai.js';
import {arenaReaction} from '../src/art.js';
import {rules} from '../src/rules.js';
import {shotArrivalPhase} from '../src/choreography.js';

test('every call-sheet suggestion is playable against the opposing scheme',()=>{
  for(const d of rules.defense)assert(rules.offense.includes(readCounter(0,d)));
  for(const o of rules.offense)assert(rules.defense.includes(readCounter(1,o)));
});

test('scouting follows played actions, including bench shifts, without reading unseen replacements',()=>{
  const tactics={offense:'Post Up',defense:'Double Team'};
  const events=Array.from({length:10},(_,i)=>({side:i%2,court:{
    offense:i===8?'Run and Gun':'Five Out',defense:'Switch Defense'}}));
  assert.deepEqual(observedTactics({tactics},{events}),{offense:'Five Out',defense:'Switch Defense'});
  assert.equal(observedTactics({tactics},{events:events.slice(-2)}).offense,'Run and Gun');
  assert.equal(tactics.offense,'Post Up');
});

test('arena LED scores match arrivals including the final free throw and no early lead hint',()=>{
  const e={type:'free',court:{andOne:true,freeThrows:[true]},points:3,side:0,score:[82,82]};
  const field=shotArrivalPhase(e),line=shotArrivalPhase(e,1);
  assert.equal(arenaReaction(e,field-.01),null);
  assert.deepEqual(arenaReaction(e,field),{side:0,points:2,big:false});
  assert.deepEqual(arenaReaction(e,line),{side:0,points:3,big:true});
  assert.equal(arenaReaction({...e,court:{freeThrows:[false,true]},points:1},.8),null);
  assert.equal(arenaReaction({type:'miss',points:0},1),null);
  assert.equal(arenaReaction({type:'block',side:0},.89),null);
  assert.deepEqual(arenaReaction({type:'block',side:0},.9),{side:1,points:0,big:true});
});
