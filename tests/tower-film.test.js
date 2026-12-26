import test from 'node:test';
import assert from 'node:assert/strict';
import {towerFilm} from '../src/tower-film.js';
import {command,createGame} from '../src/game.js';
import {replayClip} from '../src/broadcast-reel.js';

test('counterplay review counts stops once per possession and uses its opening defense',()=>{
  const event=(points,defense='Man to Man',rivalSwitch=false,quarter=1)=>({
    side:1,quarter,points,court:{rivalPlan:'roll',defense,rivalSwitch}
  });
  const us={side:0,quarter:1,points:3};
  const s={mode:'legendary',lastMatch:{events:[
    event(0,'Man to Man',true),event(1,'Switch Defense'),us,
    event(0,'Switch Defense'),event(0,'Switch Defense'),us,
    event(0,'Switch Defense'),event(3,'Switch Defense',false,2)
  ]}};
  const report=towerFilm(s);
  assert.deepEqual(report.covered,{total:3,stops:2,scheme:'Switch Defense'});
  assert.deepEqual(report.other,{total:1,stops:0,scheme:'Man to Man'});
  assert.deepEqual(report.plays.map(p=>[p.start,p.index,p.points,p.response]),[[0,1,1,false],[3,4,0,true]]);
  assert.equal(towerFilm({...s,mode:'career'}),null);
  assert.equal(towerFilm({mode:'legendary',lastMatch:{events:[us]}}),null);
  assert.equal(towerFilm({...s,lastMatch:{...s.lastMatch,forfeitSide:0}}),null);
});

test('replays preserve the recorded switch, clock and score on tower exits',()=>{
  const s=command({...createGame('legendary','DEN',22),games:82,phase:'tower',floor:15,opponent:'GSW',opponentYear:2015},'skip');
  const before=JSON.stringify(s.lastMatch);
  const {plays,plan,total,stops}=towerFilm(s);
  assert.equal(plan,'roll');
  assert(total>=plays.length&&total>=stops&&plays.length>0);
  const {events}=s.lastMatch;
  for(const {start,index,points} of plays){
    const clip=replayClip(events,start);
    assert.equal(clip.event.court.rivalPlan,'roll');
    assert.equal(clip.startClock,events[start-1].quarter===clip.event.quarter?events[start-1].clock:720);
    assert.equal(events[index].score[1]-clip.score[1],points);
  }
  assert.equal(JSON.stringify(s.lastMatch),before);
});
