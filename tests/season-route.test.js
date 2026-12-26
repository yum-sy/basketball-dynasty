import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {setOpponent,rotationStrength} from '../src/league.js';
import {exportSave,importSave} from '../src/storage.js';
import {rules} from '../src/rules.js';
import {legendarySeasons} from '../src/legend-rosters.js';

test('optional fixtures respect historical bands, remain fixed and lock on scouting or tipoff',()=>{
  const s=createGame('legendary','GSW',912);
  let offers=0;
  for(let i=0;i<82;i++){
    s.games=i;
    setOpponent(s);
    if(!s.alternate)continue;
    offers++;
    const alt=s.alternate;
    assert.notEqual(alt.team,s.team);
    assert.notEqual(alt.team,s.opponent);
    assert.ok(Number.isFinite(rotationStrength(alt)));
    const row=legendarySeasons.find(r=>r.team===alt.team&&r.year===alt.year);
    const [,lo,hi]=rules.opponentBands.find(([limit])=>i<limit);
    assert.ok(row.wins/(row.wins+row.losses)>=lo&&row.wins/(row.wins+row.losses)<=hi);
    const saved=importSave(exportSave(s));
    assert.deepEqual(saved.alternate,alt);
    const switched=command(saved,'changeOpponent');
    assert.equal(switched.rng,s.rng);
    assert.equal(switched.opponent,alt.team);
    assert.equal(switched.opponentYear,alt.year);
    assert.throws(()=>command(switched,'changeOpponent'));
    assert.throws(()=>command(command({...saved,stamps:6},'scoutOpponent'),'changeOpponent'));
    assert.throws(()=>command(command(saved,'startMatch'),'changeOpponent'));
  }
  assert.ok(offers>=8&&offers<=9);
});

test('alternate affects actual match, reward and standings once; career is independent',()=>{
  const s=createGame('legendary','DEN',202);
  for(let i=0;i<15&&!s.alternate;i++) {s.games=i;setOpponent(s);}
  const alt=s.alternate;
  const result=command(command(s,'changeOpponent'),'skip');
  assert.equal(result.lastMatch.opponent,alt.team);
  assert.equal(result.reward.team,alt.team);
  assert.equal(result.reward.year,alt.year);
  assert.ok(!result.alternate);
  assert.equal(result.table[alt.team].w,Number(!result.reward.won));
  assert.throws(()=>command(createGame('career','DEN',202),'changeOpponent'));
});
