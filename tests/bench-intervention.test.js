import test from 'node:test';
import assert from 'node:assert/strict';
import {command,createGame} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {runReport} from '../src/bench-signal.js';
import {possession,canRest} from '../src/match.js';

test('run evidence ends at our last score and excludes other periods and future plays',()=>{
  const rows=[[1,3,'make','threePoint'],[0,2,'make'],[0,0,'steal'],[1,3,'make','threePoint'],
    [1,2,'make','dunk'],[1,3,'free','layup'],[1,3,'make','threePoint']]
    .map(([side,points,type,shotType])=>({side,points,type,shotType,quarter:2}));
  rows[5].court={andOne:true,freeThrows:[true]};
  assert.deepEqual(runReport(rows,5),{points:8,threes:1,paint:2,free:1,turnovers:1,boards:0});
  rows[5].quarter=3;
  assert.equal(runReport(rows,5).points,3);
});

test('five fouls allows a saved two-minute break only with a replacement',()=>{
  let s=command(createGame('legendary','DEN',27),'startMatch');
  possession(s,s.match);
  const id=s.match.active[0][0];
  assert.throws(()=>command(s,'restFouls',{id}));
  s.match.box[0][id].pf=5;
  const short=structuredClone(s.match);
  short.sides[0]=short.sides[0].filter(p=>short.active[0].includes(p.id));
  assert.equal(canRest(short,id),false);
  s=importSave(exportSave(command(s,'restFouls',{id})));
  let seconds=0;
  while(seconds<120){
    possession(s,s.match);
    assert.ok(!s.match.active[0].includes(id));
    seconds+=s.match.last.court.elapsed;
  }
  assert.equal(s.match.foulRest,undefined);
});

test('coverage steers the same shooters outside, pressing costs stamina, old matches retain shot mix',()=>{
  const stats=(defense,legacy=false)=>{
    let threes=0,drain=0;
    for(let i=0;i<12;i++){
      const s=command(createGame('legendary','DEN',27+i),'startMatch');
      s.tactics.defense=defense;
      const m=s.match;
      if(legacy)delete m.tacticalSpacing;
      m.ball=1;
      const start=m.sides[0].reduce((n,p)=>n+p.fatigue,0);
      possession(s,m);
      drain+=m.sides[0].reduce((n,p)=>n+p.fatigue,0)-start;
      while(m.quarter===1)possession(s,m);
      threes+=m.events.filter(e=>e.side===1&&e.shotType==='threePoint').length;
    }
    return {threes,drain};
  };
  assert.ok(stats('2-3 Zone').threes>stats('3-2 Zone').threes);
  assert.ok(stats('Full Court Press').drain>stats('Full Court Press',true).drain);
});
