import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {courtFrame} from '../src/choreography.js';
import {exportSave,importSave} from '../src/storage.js';

const challenge=(opponent,opponentYear,seed=1)=>({
  ...createGame('legendary','DEN',seed),phase:'tower',floor:7,games:82,opponent,opponentYear,
  towerDraw:{kind:'ambush'}
});

test('a mid-tower surprise brings a signature adjustment but not final-only scouting',()=>{
  for(const [team,year,plan] of [['BOS',1985,'highLow'],['GSW',2015,'roll'],['GSW',2016,'cut'],
    ['LAL',1986,'roll'],['LAL',2000,'kick'],['CHI',1995,'iso']]){
    const s=challenge(team,year);
    const first=command(s,'step',{count:70});
    const end=command(importSave(exportSave(first)),'skip');
    const match=end.lastMatch;
    assert.equal(match.bossTier,7);
    assert.equal(match.dynasty.plan,plan);
    assert(!match.events.some(e=>e.court.rivalRead));
    assert.equal(end.rng,command(s,'skip').rng);
    const plain=command({...s,towerDraw:{kind:'normal'}},'startMatch');
    assert.equal(plain.match.bossTier,undefined);
  }
});

test('signature seasons affect real shot selection, pace, defense and motion',()=>{
  const shots=(team,year)=>[1,2,3].flatMap(seed=>command(challenge(team,year,seed),'skip')
    .lastMatch.events.filter(e=>e.side===1&&e.shotType&&!e.court.rivalPlan));
  const share=(events,kind)=>events.filter(e=>e.shotType===kind).length/events.length;
  const time=events=>events.reduce((t,e)=>t+e.court.elapsed,0)/events.length;
  assert(time(shots('GSW',2015))+1<time(shots('GSW',2016)));
  const hou=shots('HOU',2017);
  assert(share(hou,'threePoint')>.38);
  assert(share(hou,'midrange')<.1);
  assert(hou.every(e=>e.court.offense==='Isolation'));
  assert(share(shots('PHX',2021),'midrange')>share(shots('OKC',2011),'midrange')+.08);
  assert.equal(command(challenge('MIA',2022),'startMatch').aiTactics.defense,'2-3 Zone');
  const tandem=shots('UTA',1996);
  assert(tandem.some(e=>e.playerId.startsWith('h-malonka01-')&&e.assistId?.startsWith('h-stockjo01-')));
  for(const [team,year] of [['GSW',2015],['BOS',1985],['UTA',1996],['PHX',2021],['HOU',2017]]){
    const m=command(challenge(team,year),'skip').lastMatch;
    const e=m.events.find(e=>e.side===1&&!e.court.rivalPlan&&e.shotType&&e.type!=='free');
    const neutral={...e,court:{...e.court,rivalVariant:null}};
    assert.notDeepEqual(courtFrame(e,.39,null,m.sides).players,courtFrame(neutral,.39,null,m.sides).players);
    assert.equal(courtFrame(e,.67,null,m.sides).holder.id,e.playerId);
  }
});
