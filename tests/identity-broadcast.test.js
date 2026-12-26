import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {identities,specializations} from '../src/identity-play.js';
import {identityPlan} from '../src/identity-plan.js';
import {planClip} from '../src/watch-playback.js';
import {setOpponent} from '../src/league.js';
import {scouting} from '../src/run-plan.js';

test('Fast coverage gives each active philosophy screen time in both halves without changing the box score',()=>{
  for(const {id} of identities){
    const s=createGame('legendary','DEN',11);
    s.identity={id,level:1};
    let state=command(identityPlan(s,id).next,'startMatch'),through=0;
    const direct=command(state,'skip');
    const halves=new Set();
    while(state.match){
      const clip=planClip(state,'FAST',through);
      if(clip.detailed && clip.event.court.styleId===id && (clip.event.type!=='free'||clip.event.court.andOne)){
        halves.add(Math.ceil(clip.event.quarter/2));
        assert.notEqual(clip.beat,'압축 중계');
      }
      through=clip.through;
      state=clip.next;
    }
    assert(halves.has(1)&&halves.has(2),id);
    assert.deepEqual(state.lastMatch,direct.lastMatch);
    assert.equal(state.rng,direct.rng);
  }
});

test('evolved roles are tied to players participating in that possession',()=>{
  for(const {id} of identities)for(const {key} of specializations[id]){
    const s=createGame('legendary','DEN',11);
    s.identity={id,level:2,branch:key};
    const m=command(identityPlan(s,id).next,'skip').lastMatch;
    assert(m.events.some(e=>e.court.styleBranch===key));
    for(const {court:c} of m.events){
      if(!c.styleActive){assert(!c.styleId&&!c.styleBranch&&!c.styleCrew);continue;}
      assert.equal(c.styleId,id);
      assert.equal(c.styleBranch,key);
      const active=c.active[0];
      if(id==='bench'){
        assert.deepEqual(c.styleCrew,active.filter(pid=>!m.starters[0].includes(pid)));
        if(key==='spark')assert(c.styleCrew.includes(c.styleSpark));
      }
      if(id==='ace')assert(active.includes(c.styleAce));
      if(id==='towers'||key==='stretch')assert.deepEqual(c.styleCrew,active.filter(pid=>
        ['PF','C'].includes(m.sides[0].find(p=>p.id===pid).pos)));
    }
  }
});

test('tower scouting uses the prepared opponent starting five without rolling the live game',()=>{
  for(let floor=11;floor<=15;floor++)for(let n=0;n<8;n++){
    const s=createGame('legendary','DEN',700+n);
    Object.assign(s,{games:82,phase:'tower',floor});
    setOpponent(s);
    const before=structuredClone(s),r=scouting(s);
    assert.deepEqual(s,before);
    const m=command(s,'step',{count:1}).match;
    const five=m.sides[1].filter(p=>m.starters[1].includes(p.id));
    for(const a of [r.best,r.weak]){
      assert.equal(Math.round(five.reduce((v,p)=>v+p.attributes[a.key],0)/5),a.rating);
      assert(five.some(p=>p.id===a.player.id));
    }
  }
});
