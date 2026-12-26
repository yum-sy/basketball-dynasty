import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame,individualForecast,practiceForecast} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {filmOptions,lossStreak,readFilm,winner} from '../src/film-room.js';
import {naturalAttributeCeiling} from '../src/training-caps.js';

test('halftime lead and decisive quarter come from the scoreboard, with only that quarter’s evidence',()=>{
  const three={quarter:3,side:1,shotType:'threePoint',type:'make'};
  const m={score:[118,128],periods:[[36,23],[35,30],[21,41],[26,34]],events:[three,three,three,{...three,quarter:1}]};
  const r=readFilm(m);
  assert.equal(r.peak,18);
  assert.equal(r.q,3);
  assert.equal(r.value,3);
  assert.equal(r.key,'arc');
  assert.equal(readFilm({...m,forfeitSide:0}),null);
  const e={quarter:4,clock:0,points:3,side:0,score:[87,85]};
  assert.equal(winner({events:[e],score:e.score}),e);
  assert.equal(winner({events:[{...e,points:1}],score:e.score}),null);
});

test('film decision survives reward and reload, affects exactly the requested opener, and can be cancelled',()=>{
  let s=command(createGame('legendary','DEN',9),'skip');
  const report=readFilm(s.lastMatch);
  const tactic=filmOptions(s)[0];
  assert.throws(()=>command(s,'filmPlan',{tactic:'not a play'}));
  const planned=command(s,'filmPlan',{tactic});
  assert.deepEqual(command(planned,'filmPlan'),s);
  assert.equal(s.rng,planned.rng);
  s=command(importSave(exportSave(planned)),'reward',{choice:s.reward.offers.find(k=>!k.endsWith('Draw'))});
  const next=command(s,'startMatch');
  assert.equal(next.filmPlan,undefined);
  const m=command(next,'skip').lastMatch;
  const plays=m.events.filter(e=>e.side===report.side);
  assert.equal(plays[0].court.playCall,tactic);
  assert.equal(plays.filter(e=>e.court.playCall).length,1);
  assert.deepEqual(command(next,'skip').tactics,s.tactics);
  assert.equal(lossStreak({season:2,history:[{season:1,won:false},{season:2,won:false}]}),1);
});

test('development card previews match capped results, including a philosophy camp focus',()=>{
  for(const won of [false,true]){
    const s=command(createGame('legendary','DEN',9),'skip');
    s.identity={id:'arc',level:1};
    s.reward={won,offers:['prospectCamp','teamPractice'],prospectIds:s.roster.slice(0,2).map(p=>p.id)};
    const before=structuredClone(s);
    for(const choice of s.reward.offers){
      const rows=practiceForecast(s,choice);
      assert.deepEqual(before,s);
      const applied=command(s,'reward',{choice});
      // Selecting a reward also schedules the next opponent. Preview must not alter that draw.
      assert.equal(applied.rng,command(before,'reward',{choice}).rng);
      for(const row of rows){
        const p=applied.roster.find(p=>p.id===row.id);
        const original=s.roster.find(v=>v.id===row.id);
        assert.equal(row.after,p.ovr);
        assert.equal(row.gains,Object.keys(p.attributes).filter(k=>p.attributes[k]>original.attributes[k]).length);
        if(row.skill){
          assert.ok(['threePoint','offBallMovement'].includes(row.skill));
          assert.ok(p.attributes[row.skill]<=naturalAttributeCeiling(p,row.skill));
        }
      }
    }
    s.reward={won,offers:['growth','tactics'],category:'shooting'};
    const id=s.roster[0].id,preview=individualForecast(s,id);
    const p=command(s,'reward',{choice:'growth',id}).roster[0];
    assert.equal(preview.after,p.ovr);
    for(const {key,to} of preview.gains)assert.equal(to,p.attributes[key]);
  }
});
