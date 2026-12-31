import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {boostLabel,callSource,callReport,recentInstruction,shotLabel} from '../src/call-report.js';
import {storyBeat} from '../src/broadcast-reel.js';

const en=(_,value)=>value;
test('a called zone steal remains visible after the timeout boosts both subsequent base shots',()=>{
  let s=command(createGame('legendary','ATL',690),'step',{count:26});
  s=command(command(s,'timeout'),'callPlay',{side:1,tactic:'2-3 Zone'});
  s=command(s,'step',{count:3});
  const events=s.match.events;
  const [steal,miss,three]=events.slice(-3);
  assert.equal(steal.type,'steal');
  assert.equal(steal.court.playCall,'2-3 Zone');
  assert.equal(callSource(steal,en),'Your call');
  assert.equal(boostLabel(steal,en),'Timeout boost → next shot');
  assert.equal(shotLabel(steal,en),'');
  assert.equal(callReport(steal,s.match.sides,en).result,'Steal');
  assert.equal(miss.side,0);
  assert.equal(three.side,1);
  assert.equal(three.points,3);
  assert.equal(three.court.defense,s.tactics.defense);
  for(const play of [miss,three]){
    assert.equal(callSource(play,en),'Team');
    assert.equal(boostLabel(play,en),'Timeout boost used');
  }
  assert.equal(recentInstruction(events,1),steal);
  assert.equal(recentInstruction(events,2),undefined);
  assert.equal(recentInstruction([...events,{quarter:1},{quarter:1}],1),undefined);
  assert.equal(callSource({court:{benchOffense:'Post Up'}},en),'Bench');
});
test('a blocked shot with an offensive rebound is not a defensive stop',()=>{
  const play={type:'block',side:1,points:0,score:[0,0],reboundSide:1,rebounderId:'r',court:{playCall:'2-3 Zone'}};
  assert.equal(storyBeat([play],0).kind,'block');
});
test('a repeated team scheme gets one review without a second boost and undoing an edit gets none',()=>{
  let s=command(createGame('legendary','BOS',917),'startMatch');
  for(const defense of ['2-3 Zone','Man to Man','2-3 Zone']){
    s=command(s,'tactics',{defense});
    do {s=command(s,'step');}while(s.match.last.side!==1);
    assert.equal(callSource(s.match.last,en),'New scheme');
    assert.equal(s.match.reviewPlans[1],null);
    while(s.match.instructions[1])s=command(s,'step');
  }
  assert.equal(s.match.last.court.instruction,undefined);
  s=command(command(s,'tactics',{defense:'Man to Man'}),'tactics',{defense:'2-3 Zone'});
  assert.equal(s.match.reviewPlans[1],null);
  do {s=command(s,'step');}while(s.match.last.side!==1);
  assert.equal(callSource(s.match.last,en),'Team');
});
