import {signStartingFive} from './fixtures/match-roster.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,command,luxuryTax,ranking} from '../src/game.js';
import {players} from '../src/data.js';
test('deterministic quarter-by-quarter simulation survives JSON restore',()=>{
  const state=createGame('legendary','BOS',11);
  const skipped=command(state,'skip');
  let stepped=command(state,'startMatch');
  while(stepped.match)stepped=command(JSON.parse(JSON.stringify(stepped)),'step',{count:20});
  assert.deepEqual(stepped,skipped);
  assert.equal(skipped.roster.length,12);
  for(const [side,stats] of skipped.lastMatch.box.entries()){
    const rows=Object.values(stats);
    assert.equal(rows.reduce((n,x)=>n+x.pts,0),skipped.lastMatch.score[side]);
    assert.equal(rows.reduce((n,x)=>n+x.seconds,0),(2880+(skipped.lastMatch.quarter-4)*300)*5);
  }
});
test('career calendar faces every opponent once, settles finances, and continues',()=>{
  let s=createGame('career','BOS',14);
  assert.equal(s.coins,100);assert.equal(luxuryTax(180),60);
  for(let count=0;count<5;count++){
    const saved=JSON.stringify(s);
    for(const action of ['startMatch','step','skip'])assert.throws(()=>command(s,action),/5명 이상/);
    assert.equal(JSON.stringify(s),saved);
    s=command(s,'emergency');
  }
  assert.equal(command(s,'startMatch').roster.length,5);
  while(s.roster.length<12)s=command(s,'emergency');
  for(let i=0;i<29;i++)s=command(s,'skip');
  assert.equal(new Set(s.history.map(m=>m.opponent)).size,29);
  assert.ok(Object.values(s.table).every(row=>row.w+row.l===29));
  assert.equal(ranking(s).length,30);
  while(s.phase==='playoffs')s=command(s,'skip');
  s=command(s,'nextSeason');
  assert.equal(s.season,2021);assert.equal(s.games,0);assert.ok(s.seasons[0].champion);
});
test('draw transaction, signing, duplicate improvement and preserved age',()=>{
  const empty=createGame('career','LAL',777);
  const drawn=command(empty,'draw',{count:10});assert.equal(empty.coins,100);assert.equal(drawn.coins,90);
  assert.equal(drawn.pending[8].version,'ROOKIE');assert.equal(drawn.pending[9].version,'PRIME');
  const versions=new Map();
  for(const season of players)versions.set(season.identityId,(versions.get(season.identityId)??0)+1);
  const candidate=players.find(season=>versions.get(season.identityId)>1);
  for(const [version,years] of Object.entries({ROOKIE:4,STANDARD:3,PRIME:2,VETERAN:1})){
    const recruited=command({...drawn,pending:[{...candidate,version}]},'sign',{years:99});
    assert.equal(recruited.roster[0].years,years);
  }
  let s=command({...drawn,pending:[candidate]},'sign',{index:0,years:3});const p=s.roster[0];
  s.pending=[players.find(x=>x.identityId===p.identityId)];
  s=command(s,'sign',{action:'star'});assert.equal(s.roster[0].stars,2);
  s.pending=[players.find(x=>x.identityId===p.identityId&&x.id!==p.id)];
  s.roster[0].age=39;s.roster[0].injury=3;
  s.tactics.focusId=s.roster[0].id;s.tactics.matchups={rival:s.roster[0].id};
  s=command(s,'sign',{action:'replace'});
  assert.equal(s.tactics.focusId,s.roster[0].id);assert.equal(s.tactics.matchups.rival,s.roster[0].id);
  assert.equal(s.roster[0].age,39);assert.equal(s.roster[0].injury,3);assert.equal(s.roster[0].years,p.years);
});
test('82 games then elimination or clear, tower recruitment and no money',()=>{
  let s=createGame('legendary','ATL',125);
  assert.ok(!('coins' in s));assert.throws(()=>command(s,'draw'));
  for(let i=0;i<82;i++){
    s=command(s,'skip');
    if(s.reward.won&&s.reward.offers.includes('growth'))s=command(s,'reward',{choice:'growth'});
    else{const rival=s.reward.team;s=command(s,'reward',{choice:'draw'});assert.equal(s.pending[0].team,rival);s=command(s,'sign',{action:'pass'});}
  }
  assert.equal(s.phase,'tower');assert.ok(s.floor>=1&&s.floor<=4);
  while(s.phase==='tower'){s=command(s,'skip');const reward=s.reward;s=command(s,'reward',{choice:'draw'});assert.equal(s.pending[0].team,reward.team);if(reward.won)assert.equal(s.pending[0].year,reward.year);s=command(s,'sign',{action:'pass'});}
  const next=command(s,'inherit',{id:s.roster[0].id});
  assert.equal(new Set(next.roster.map(p=>p.identityId)).size,12);assert.equal(next.seasons.length,1);
});
test('training uses fatigue and underlying ratings; snapshots remain isolated',()=>{
 let s=signStartingFive(createGame('career','CHI',15));
 const original=structuredClone(s),id=s.roster[0].id;
 const trained=command(s,'train',{id,category:'shooting',intensity:'high'});
 assert.equal(Object.keys(trained.roster[0].attributes).length,25);
 assert.deepEqual(s,original);
 assert.ok(trained.roster[0].fatigue>s.roster[0].fatigue);
 assert.throws(()=>command(trained,'train',{id}));
 const fresh=command(trained,'skip');
 const underReview=structuredClone(fresh);command(fresh,'skip');assert.deepEqual(fresh,underReview);
});
test('inheritance projects reset growth on loss, carries stars, and increments accumulated age',async()=>{
  const {inheritancePreview}=await import('../src/game.js');
  const s=createGame('legendary','BOS',7);s.phase='ended';s.reason='towerLoss';
  const athlete=s.roster[0];athlete.age=39;athlete.stars=3;athlete.growth=20;athlete.specialization={threePoint:14};
  const preview=inheritancePreview(s,athlete.id);
  assert.equal(preview.age,41);assert.equal(preview.stars,3);assert.equal(preview.player.specialization.threePoint,0);
  assert.ok(preview.retirementRisk>0&&preview.retirementRisk<1);
  assert.equal(athlete.age,39);assert.equal(athlete.specialization.threePoint,14);
});

test('drawing and passing never raise cash, and release and recruitment follow the same pay-as-you-play economics',()=>{
  let s=createGame('career','BOS',84);
  const cash=s.money,coins=s.coins;
  for(let batch=0;batch<3;batch++){
    s=command(s,'draw',{count:10});
    while(s.pending.length)s=command(s,'sign',{action:'pass'});
  }
  assert.equal(s.money,cash);
  assert.equal(s.coins,coins-30);
  const unique=[...new Map(players.map(p=>[p.identityId,p])).values()].slice(0,13);
  for(const p of unique.slice(0,12))s=command({...s,pending:[p]},'sign');
  assert.equal(s.money,cash);
  const outgoing=s.roster[0],incoming=unique[12];
  s.tactics.focusId=outgoing.id;
  s.pending=[incoming];
  const options={action:'sign',releaseId:outgoing.id};
  const released=command(s,'release',{id:outgoing.id});
  assert.equal(released.money,cash);
  assert.deepEqual(command(released,'sign'),command(s,'sign',options));
  assert.equal(command({...s,money:0},'sign',options).money,0);
  const after=command(s,'sign',options);
  assert.equal(after.money,cash);
  assert.equal(after.roster.length,12);
  assert(!after.roster.some(p=>p.id===outgoing.id));
  assert(after.roster.some(p=>p.identityId===incoming.identityId));
});

test('legendary training offers survive reload and apply their stated award once',()=>{
  const played=command(createGame('legendary','BOS',21),'skip');
  const restored=JSON.parse(JSON.stringify(played));
  assert.deepEqual(restored.reward,played.reward);
  const categories=['general','shooting'];
  for(const won of [false,true])for(const category of categories){
    const s={...restored,reward:{...restored.reward,won,category,offers:['growth','recover']}};
    const p=s.roster[0];p.potential=100;
    assert.throws(()=>command(s,'reward',{choice:'tactics'}));
    const next=command(s,'reward',{choice:'growth',id:p.id});
    const amount=(category==='general'?1:3)*(won?2:1);
    const rating=category==='general'?p.ovr:p.attributes.threePoint;
    const gain=amount*Math.min(1,(100-rating)/25);
    const after=next.roster[0];
    if(category==='general')assert.equal(after.growth,p.growth+gain);
    else{
      assert.equal(after.specialization.threePoint,(p.specialization?.threePoint??0)+gain);
      assert.equal(after.attributes.strength,p.attributes.strength);
    }
    assert(after.attributes.threePoint>=p.attributes.threePoint);
    assert.throws(()=>command(next,'reward',{choice:'growth'}));
  }
});
