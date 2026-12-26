import test from 'node:test';
import assert from 'node:assert/strict';
import {growthLeader,rewardFit,weakestRole} from '../src/office-insights.js';
import {calledPlays} from '../src/broadcast-reel.js';
import {command,createGame} from '../src/game.js';
import {recoveryPreview} from '../src/squad-preview.js';

test('office tips distinguish missing positions, actual training room and style skill ceilings',()=>{
  const players=['PG','SG','SF','PF','C'].flatMap(pos=>[{pos,ovr:80},{pos,ovr:76}]);
  players[4].injury=1;
  assert.equal(weakestRole(players),'SF');
  const young={ovr:71,potential:87,attributes:{threePoint:72}};
  const capped={ovr:88,potential:89,attributes:{threePoint:100}};
  const state={identity:{id:'arc'},reward:{category:'shooting'}};
  assert.equal(growthLeader([capped,young]),young);
  assert.equal(rewardFit(state,'growth',[capped,young]),'threePoint');
  assert.equal(rewardFit(state,'growth',[capped]),null);
  state.reward.category='physical';
  assert.equal(rewardFit(state,'growth',[young]),null);
});

test('preview counts only starters crossing the fatigue threshold without altering recovery or save',()=>{
  const s=command(createGame('legendary','ATL',88),'skip');
  s.reward.offers=['recover','tactics'];
  s.roster.forEach((p,i)=>{p.fatigue=i===1?44:46;});
  const starters=s.roster.slice(0,5);
  const {refreshed,...rest}=recoveryPreview(s,starters);
  assert.equal(refreshed,4);
  assert.equal(starters[0].fatigue,46);
  const after=command(s,'reward',{choice:'recover'});
  assert.deepEqual(after.lastTeamRecovery,rest);
});

test('calls replay keeps misses and stops, distinguishes defense and preserves event order',()=>{
  const events=[
    {side:0,type:'miss',court:{active:[[],[]],playCall:'Isolation'}},
    {side:0,type:'make',court:{active:[[],[]],offense:'Post Up'}},
    {side:1,type:'block',court:{active:[[],[]],offense:'Five Out',instruction:2,defense:'2-3 Zone'}},
    {side:1,type:'make',court:{active:[[],[]],playCall:'Switch'}},
    {side:0,type:'make',court:{playCall:'Isolation'}}
  ];
  assert.deepEqual(calledPlays(events),[
    {index:0,start:0,tactic:'Isolation'},
    {index:2,start:2,tactic:'2-3 Zone'},
    {index:3,start:3,tactic:'Switch'}
  ]);
});
