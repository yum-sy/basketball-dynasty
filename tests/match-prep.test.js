import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,command} from '../src/game.js';
import {assemble} from '../src/league.js';
import {matchBrief,applyPrepShift,preparedGuard} from '../src/match-prep.js';
import {exportSave,importSave} from '../src/storage.js';

test('reading, selecting and cancelling prep preserve the uncoached match, RNG and base team plan',()=>{
  const s=createGame('legendary','BOS',194);
  const rng=s.rng;
  assert.deepEqual(matchBrief(s),matchBrief(s));
  const chosen=command(s,'prepareMatch',{selected:true});
  assert(matchBrief(chosen).selected);
  assert.equal(chosen.rng,rng);
  const cancel=command(chosen,'prepareMatch',{selected:false});
  assert.deepEqual(command(cancel,'skip').lastMatch,command(s,'skip').lastMatch);
  assert.deepEqual(chosen.tactics,s.tactics);
});

test('a prepared tower matchup carries its named season player through save/restore and a measured game',()=>{
  const s=createGame('legendary','LAL',103);
  s.phase='tower';s.floor=5;s.opponent='GSW';s.opponentYear=2015;
  const offer=matchBrief(s);
  assert.equal(offer.year,2015);
  assert.deepEqual([offer.record.wins,offer.record.losses,offer.record.conferenceChampion],[73,9,true]);
  const prepared=command(s,'prepareMatch',{selected:true});
  const restored=importSave(exportSave(prepared));
  const live=command(restored,'startMatch');
  const m=command(live,'skip').lastMatch;
  assert.equal(m.prep.targetId,offer.threat.id);
  assert.equal(m.prepResult.playerId,offer.player.id);
  const defended=m.events.filter(e=>e.side===1 && e.playerId===offer.threat.id && e.defenderId===offer.player.id);
  assert(defended.length);
  assert.equal(m.events.filter(e=>e.court.prepMoment).length,1);
  const attempts=defended.filter(e=>e.type==='make'||e.type==='miss'||e.type==='block'||e.type==='teamBoard'||e.type==='offReb'||e.court.andOne);
  assert.equal(m.prepResult.fga,attempts.length);
  assert(m.prepResult.seconds>0);
  assert.equal(live.matchPrep,undefined);
});
test('matchup exchanges defenders, respects manual assignments and excludes injured or departed players',()=>{
  const s=createGame('career','BOS',44);
  assert.equal(matchBrief(s),null);
  s.roster=assemble(s,s.team,s.season);
  const brief=matchBrief(s);
  const picked=command(s,'prepareMatch',{selected:true});
  picked.roster=picked.roster.filter(p=>p.id!==brief.player.id);
  assert.equal(matchBrief(picked).selected,false);
  assert.equal(command(picked,'startMatch').match.prep,undefined);
  const atk=[{id:'X'},{id:'Y'}],def=[{id:'A'},{id:'B'}];
  const m={prep:{plan:'matchup',targetId:'X',playerId:'B'}};
  assert.equal(preparedGuard(m,atk,def,atk[0]),def[1]);
  assert.equal(preparedGuard(m,atk,def,atk[1]),def[0]);
  assert.equal(preparedGuard(m,atk,def,atk[0],{X:'A'}),null);
});
test('reserve big gets the early Q1 substitution only if available; receipt counts actual floor possessions',()=>{
  const s=createGame('legendary','BOS',194);
  s.lastMatch={box:[{b:{reb:24,oreb:4}}, {a:{oreb:12}}]};
  const brief=matchBrief(s);
  assert.equal(brief.plan,'boards');
  const chosen=command(s,'prepareMatch',{selected:true});
  const played=command(chosen,'skip').lastMatch;
  const seen=played.events.filter(e=>e.court.prepMoment==='boards');
  assert.equal(seen.length,1);
  assert(seen[0].court.active[0].includes(brief.player.id));
  const minutes=played.events.filter(e=>e.court.active[0].includes(brief.player.id)).reduce((n,e)=>n+e.court.elapsed,0);
  assert.equal(played.prepResult.seconds,minutes);
  const lineup=[{id:'a'},{id:'b'},{id:'c'},{id:'d'},{id:'e'}];
  const before=structuredClone(lineup);
  applyPrepShift({quarter:1,clock:580,prep:{plan:'boards',playerId:'none'}},lineup,[]);
  assert.deepEqual(lineup,before);
});

test('a high-tempo game with the same opposing rebounds can yield a different preparation',()=>{
  const s=createGame('legendary','BOS',194);
  const report=defensive=>{
    s.lastMatch={box:[{our:{reb:defensive+3,oreb:3}},{opp:{oreb:8}}]};
    return matchBrief(s);
  };
  let brief=report(12);
  assert.deepEqual([brief.priorBoards,brief.boardChances,brief.plan],[8,20,'boards']);
  brief=report(36);
  assert.deepEqual([brief.priorBoards,brief.boardChances,brief.plan],[8,44,'matchup']);
  s.lastMatch={box:[{}, {partial:{oreb:15}}]};
  assert.equal(matchBrief(s).plan,'matchup');
  s.lastMatch.events=Array.from({length:20},(_,i)=>({side:1,reboundSide:i<8?1:0,rebounderId:'credited'}));
  s.lastMatch.events.push({side:1,type:'teamBoard'});
  assert.equal(matchBrief(s).boardChances,20);
  assert.equal(matchBrief(s).plan,'boards');
});

test('defender depends on the threat and available game fitness, including guards who drive',()=>{
  const s=createGame('career','BOS',31);
  s.roster=assemble(s,s.team,s.season);
  const [outside,inside]=s.roster;
  for(const p of s.roster)p.minutes=0;
  for(const p of [outside,inside]){
    p.minutes=30;p.pos='SG';p.condition=100;p.fatigue=0;
    p.attributes={...p.attributes,speed:75,strength:75};
  }
  Object.assign(outside.attributes,{perimeterDefense:91,interiorDefense:50});
  Object.assign(inside.attributes,{perimeterDefense:78,interiorDefense:88});
  const star={id:'test-star',name:'Test',identityId:'test',ovr:80,pos:'SG',attributes:{
    threePoint:95,insideScoring:60,driving:60,midrange:60,offBallMovement:85,strength:65}};
  s.aiRosters={[s.opponent]:[star]};
  let brief=matchBrief(s);
  assert.deepEqual([brief.threat.stat,brief.player.id],['threePoint',outside.id]);
  outside.condition=45;outside.fatigue=90;
  assert.equal(matchBrief(s).player.id,inside.id);
  outside.condition=100;outside.fatigue=0;
  Object.assign(star.attributes,{threePoint:68,driving:96,insideScoring:90});
  brief=matchBrief(s);
  assert.deepEqual([brief.threat.stat,brief.player.id],['driving',inside.id]);
});

test('turnover and spacing flags require sufficient real opportunities and respect the existing focal player',()=>{
  const s=createGame('legendary','BOS',194);
  const line={tov:19,fga:82,threeAtt:36};
  s.lastMatch={box:[{our:line},{}],possessions:[100,100]};
  assert.equal(matchBrief(s).plan,'security');
  s.lastMatch.possessions[0]=120;
  assert.equal(matchBrief(s).plan,'matchup');
  s.lastMatch.possessions[0]=100;line.threeAtt=12;
  assert.equal(matchBrief(s).plan,'spacing','stronger spacing need outranks mild turnover need');
  s.tactics.focusId=s.roster[0].id;
  assert.equal(matchBrief(s).plan,'matchup');
  delete s.tactics.focusId;
  delete line.threeAtt;
  s.lastMatch.possessions=undefined;
  assert.equal(matchBrief(s).plan,'matchup','missing legacy stats are unknown');
});

test('spark requires a fresh positional substitute; only the actual bench spell counts',()=>{
  const s=createGame('legendary','BOS',195);
  s.lastMatch={box:[{},{}]};
  const tired=s.roster[0];tired.condition=61;tired.fatigue=65;
  const offer=matchBrief(s);
  assert.equal(offer.plan,'spark');
  assert.equal(offer.restPlayer.id,tired.id);
  const played=command(command(s,'prepareMatch',{selected:true}),'skip').lastMatch;
  const relevant=played.events.filter(e=>e.quarter===1 && e.clock+e.court.elapsed<=630 &&
    e.clock+e.court.elapsed>480 && e.court.active[0].includes(offer.player.id));
  const rest=relevant.filter(e=>!e.court.active[0].includes(tired.id));
  assert(rest.length);
  assert(rest.every(e=>new Set(e.court.active[0]).size===5));
  assert.equal(played.prepResult.restSeconds,rest.reduce((n,e)=>n+e.court.elapsed,0));
  assert.equal(played.prepResult.points,relevant.filter(e=>e.side===0 && e.playerId===offer.player.id).reduce((n,e)=>n+e.points,0));
  for(const p of s.roster.slice(5)){p.condition=48;p.fatigue=96;}
  assert.equal(matchBrief(s).plan,'matchup');
});
