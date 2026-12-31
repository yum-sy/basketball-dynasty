import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,command} from '../src/game.js';
import {planClip} from '../src/watch-playback.js';
import {viewedMatch,courtNames,playCaption} from '../src/broadcast-read.js';

test('court reads show the active five but never reveal a skipped-ahead shot or commit it',()=>{
  let s=command(createGame('legendary','ATL',33),'startMatch');
  const opening=planClip(s,'FAST');
  const initial=viewedMatch(s,opening,false);
  assert.deepEqual(initial.active.map(ids=>ids.length),[5,5]);
  assert.equal(initial.events.length,0);
  assert.equal(s.match.active[0].length,0);
  for(let i=0;i<20;i++){
    const clip=planClip(s,'FAST');
    if(clip.count>1 && clip.event.points){
      const checkpoint=structuredClone(s);
      const preview=viewedMatch(s,clip,false);
      assert.deepEqual(preview.score,clip.score);
      assert.equal(preview.events.length,clip.index-1);
      assert.deepEqual(viewedMatch(s,clip,true).score,clip.event.score);
      assert.deepEqual(s,checkpoint);
      return;
    }
    s=clip.next;
  }
  assert.fail('No compressed scoring play');
});

test('a last second game-winning shot remains unseen until the play finishes',()=>{
  const s=command(createGame('legendary','DEN',140),'startMatch');
  const game=command(s,'skip').lastMatch;
  const prior=command(s,'step',{count:game.events.length-1});
  const final=planClip(prior,'FAST');
  assert.ok(!final.next.match);
  assert.ok(prior.match.score[0]<prior.match.score[1] && game.score[0]>game.score[1]);
  assert.equal(viewedMatch(prior,final,false).events.length,game.events.length-1);
  assert.deepEqual(viewedMatch(prior,final,false).box,prior.match.box);
  assert.deepEqual(viewedMatch(prior,final,true).box,game.box);
  assert.ok(prior.match);
});

test('block and steal captions credit the defender even after returning to a stored event',()=>{
  for(const [type,term] of [['block','Block'],['steal','Steal']]){
    const event={type,name:'Shooter',defenderName:'Guard',text:'Shooter · '+term};
    assert.equal(playCaption(event,s=>s,(_,en)=>en),'Guard · '+term+' ← Shooter');
    delete event.defenderName;
    assert.notEqual(playCaption(event,s=>s,(_,en)=>en),event.text);
  }
});

test('name tags distinguish teammates, skip Jr. and Roman suffixes in both languages',()=>{
  const raw=['Kevin Porter Jr.','Michael Porter Jr.','Kelly Oubre Jr.','이름 주니어','선수 3세','Gary Trent II'];
  const label=courtNames([raw.map(name=>({name}))],s=>s);
  assert.deepEqual(raw.map(label),['K. Porter','M. Porter','Oubre','이름','선수','Trent']);
});
