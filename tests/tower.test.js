import test from 'node:test';
import assert from 'node:assert/strict';
import {towerCandidates,drawTower} from '../src/tower.js';
import {legendarySeasons as archive} from '../src/legend-rosters.js';
import {createGame,command} from '../src/game.js';
import {exportSave,importSave} from '../src/storage.js';
import {setOpponent} from '../src/league.js';

test('overlapping title and non-title paths preserve the six-team gate',()=>{
  const top=towerCandidates(archive,13);
  const last=towerCandidates(archive,15);
  assert.equal(top.length,15);
  assert.deepEqual(last.map(r=>r.team+r.year).sort(),['BOS1985','CHI1995','GSW2015','GSW2016','LAL1986','LAL2000']);
  assert(last.every(r=>top.includes(r)));
  for(const floor of [1,4,7,10,13,15]){
    const rows=towerCandidates(archive,floor);
    assert(rows.every(r=>r.playoffs));
    assert(rows.some(r=>!r.champion));
    assert.equal(new Set(rows).size,rows.length);
  }
  assert.throws(()=>towerCandidates(archive,16));
  assert.throws(()=>towerCandidates(archive,0));
});

test('draws separate rare gates, avoid rematches and retain a mix of eras',()=>{
  let recent=0,hard=0,easy=0;
  const finals=towerCandidates(archive,15);
  for(let i=1;i<=250;i++){
    const s={rng:Math.imul(i,2654435761)>>>0,history:[]};
    const seen=new Set(),special=new Set();
    for(s.floor=1;s.floor<=15;s.floor++){
      const r=drawTower(s,archive),kind=s.towerDraw.kind;
      assert(!seen.has(r));
      assert.notEqual(r.team,s.opponent);
      seen.add(r);
      if(kind!=='normal'){
        assert(!special.has(kind));
        special.add(kind);
        if(kind==='ambush'){
          hard++;
          assert(s.floor>=5&&s.floor<=9&&finals.includes(r));
        }else{
          easy++;
          assert(s.floor>=10&&s.floor<=14&&towerCandidates(archive,4).includes(r));
        }
      }else assert(towerCandidates(archive,s.floor).includes(r));
      recent+=Number(r.year>=2006);
      s.opponent=r.team;
      s.history.push({phase:'tower',opponent:r.team,opponentYear:r.year,drawKind:kind});
    }
  }
  assert(recent/3750>.60&&recent/3750<.69);
  assert(hard>30&&hard<95&&easy>25&&easy<80);
});

test('saving a surprise preserves its opponent, second set and outcome',()=>{
  const s={...createGame('legendary','DEN',11),games:82,phase:'tower',floor:7};
  for(let i=0;i<500;i++){
    setOpponent(s);
    if(s.towerDraw.kind==='ambush')break;
  }
  assert.equal(s.towerDraw.kind,'ambush');
  const reload=importSave(exportSave(s));
  const start=command(reload,'startMatch');
  assert.equal(start.match.bossTier,7);
  const result=command(start,'skip');
  assert.equal(result.history.at(-1).drawKind,'ambush');
  assert.equal(result.rng,command(s,'skip').rng);
});
