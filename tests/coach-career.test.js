import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,command} from '../src/game.js';
import {coachingRecord,coachStyles} from '../src/coach-career.js';
import {importSave,exportSave} from '../src/storage.js';

function roster(){
  let s=createGame('career','BOS',14);
  while(s.roster.length<12)s=command(s,'emergency');
  return s;
}
test('coach styles apply real schemes at the normal cost, preserve custom roles and never create an instruction bonus',()=>{
  const s={...roster(),familiarity:22};
  for(const plan of coachStyles){
    const applied=command(s,'coachStyle',{id:plan.id});
    const manual=command(s,'tactics',plan);
    assert.deepEqual(applied,{...manual,coachStyle:plan.id});
    assert.equal(applied.familiarity,10);
    assert.equal(command(applied,'coachStyle',{id:plan.id}).familiarity,10);
    assert.deepEqual(command(applied,'coachStyle',{id:null}),manual);
    const played=command(applied,'skip'),ref=command(manual,'skip');
    assert.deepEqual(played.lastMatch.score,ref.lastMatch.score);
    assert.equal(played.rng,ref.rng);
    const use=played.lastMatch.events.filter(e=>e.side===0?e.court.offense===plan.offense:e.court.defense===plan.defense);
    assert.deepEqual(played.history.at(-1).coach,{id:plan.id,hits:use.length,total:played.lastMatch.events.length});
  }
  assert.throws(()=>command(s,'coachStyle',{id:'fake'}));
  assert.throws(()=>command(command(s,'startMatch'),'coachStyle',{id:'arc'}));
  assert.throws(()=>command(createGame('legendary','BOS',1),'coachStyle',{id:'arc'}));
});
test('the coaching archive counts each game once and retains the chosen philosophy and earlier styles across seasons',()=>{
  let s=command(roster(),'skip');
  assert.equal(coachingRecord(s).rows.size,0);
  const first=s.history[0];
  s=command(s,'coachStyle',{id:'pace'});
  for(let i=0;i<8;i++)s=command(s,'skip');
  s=command(s,'coachStyle',{id:'relay'});
  while(s.phase==='regular'||s.phase==='playoffs')s=command(s,'skip');
  const before=coachingRecord(s);
  assert.equal(before.titles,Number(s.team===s.champion));
  assert.equal(before.post,s.history.filter(g=>g.phase==='playoffs'&&g.won).length);
  assert.equal(before.wins+before.losses,s.history.length);
  assert.equal(before.rows.get('pace').wins+before.rows.get('pace').losses,8);
  s=importSave(exportSave(command(s,'nextSeason')));
  assert.deepEqual(coachingRecord(s),before);
  assert.deepEqual(s.history[0],first);
  assert.equal(s.coachStyle,'relay');
  assert.equal(s.season,2021);
});
