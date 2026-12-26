import test from 'node:test';
import assert from 'node:assert/strict';
import {towerStory,towerTwist} from '../src/tower-story.js';
import {rivalReport} from '../src/tower-report.js';
import {legendarySeasons,legendaryPool} from '../src/legend-rosters.js';
import {towerStyle} from '../src/tower-style.js';
import {towerCandidates} from '../src/tower.js';

const ko=k=>k,en=(_,e)=>e;
test('every tower opponent has a compact localized story and readable scheme',()=>{
  const giants=new Set(towerCandidates(legendarySeasons,13));
  for(const row of legendarySeasons.filter(x=>x.playoffs)){
    const s={mode:'legendary',phase:'tower',opponent:row.team,opponentYear:row.year};
    const plan=towerStyle(s,legendaryPool(row.team).filter(p=>p.year===row.year));
    const line=towerStory(s,en),report=rivalReport(plan.id,en,s);
    assert.ok(line && line.length<=36 && report.title && report.read,row.team+row.year);
    assert.doesNotMatch(line+report.title+report.read,/[가-힣]/);
    assert.match(towerStory(s,ko),/[가-힣]/);
    if(giants.has(row))assert.ok(!line.includes(' · '),row.team+row.year);
  }
});
test('twists only appear in the tower and the two Warriors runs have different stories',()=>{
  const game={phase:'tower',opponent:'GSW',opponentYear:2015,towerDraw:{kind:'ambush'}};
  assert.match(towerStory(game,en),/73/);
  assert.match(towerStory({...game,opponentYear:2016},en),/16–1/);
  assert.notEqual(towerTwist(game,en),towerTwist({...game,towerDraw:{kind:'opening'}},en));
  game.phase='regular';
  assert.equal(towerStory(game,en),'');
  assert.equal(towerTwist(game,en),'');
});
